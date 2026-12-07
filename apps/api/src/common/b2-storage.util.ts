import * as crypto from 'crypto';

interface B2AuthResponse {
  accountId: string;
  authorizationToken: string;
  apiUrl: string;
  downloadUrl: string;
  allowed?: {
    bucketId?: string;
    bucketName?: string;
  };
}

export function isB2Configured(): boolean {
  return Boolean(
    process.env.B2_KEY_ID?.trim() &&
      process.env.B2_APPLICATION_KEY?.trim() &&
      process.env.B2_BUCKET_NAME?.trim(),
  );
}

async function authorizeB2(): Promise<{
  auth: B2AuthResponse;
  bucketId: string;
  bucketName: string;
}> {
  const keyId = process.env.B2_KEY_ID!.trim();
  const appKey = process.env.B2_APPLICATION_KEY!.trim();
  const bucketName = process.env.B2_BUCKET_NAME!.trim();

  const basic = Buffer.from(`${keyId}:${appKey}`).toString('base64');
  const res = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    headers: { Authorization: `Basic ${basic}` },
  });

  if (!res.ok) {
    throw new Error(`Backblaze B2 auth failed (${res.status}): ${await res.text()}`);
  }

  const auth = (await res.json()) as B2AuthResponse;
  let bucketId = auth.allowed?.bucketId;

  if (!bucketId) {
    const listRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_list_buckets`, {
      method: 'POST',
      headers: {
        Authorization: auth.authorizationToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accountId: auth.accountId, bucketName }),
    });
    if (!listRes.ok) {
      throw new Error(`Backblaze B2 list buckets failed (${listRes.status})`);
    }
    const listData = (await listRes.json()) as { buckets: { bucketId: string; bucketName: string }[] };
    bucketId = listData.buckets.find((b) => b.bucketName === bucketName)?.bucketId;
  }

  if (!bucketId) {
    throw new Error(`Backblaze B2 bucket "${bucketName}" not found`);
  }

  return { auth, bucketId, bucketName };
}

export async function uploadToB2(
  objectPath: string,
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  const { auth, bucketId, bucketName } = await authorizeB2();

  const urlRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_get_upload_url`, {
    method: 'POST',
    headers: {
      Authorization: auth.authorizationToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucketId }),
  });

  if (!urlRes.ok) {
    throw new Error(`Backblaze B2 get_upload_url failed (${urlRes.status})`);
  }

  const { uploadUrl, authorizationToken } = (await urlRes.json()) as {
    uploadUrl: string;
    authorizationToken: string;
  };

  const sha1 = crypto.createHash('sha1').update(buffer).digest('hex');
  const encodedPath = objectPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: authorizationToken,
      'X-Bz-File-Name': encodedPath,
      'Content-Type': mimeType || 'application/octet-stream',
      'Content-Length': String(buffer.length),
      'X-Bz-Content-Sha1': sha1,
    },
    body: new Uint8Array(buffer),
  });

  if (!uploadRes.ok) {
    throw new Error(`Backblaze B2 upload failed (${uploadRes.status}): ${await uploadRes.text()}`);
  }

  return `b2://${bucketName}/${objectPath}`;
}

export async function getB2SignedDownloadUrl(
  storageRef: string,
  expiresInSeconds = 900,
): Promise<string> {
  const { auth, bucketId, bucketName } = await authorizeB2();
  const prefix = `b2://${bucketName}/`;
  const objectPath = storageRef.startsWith(prefix)
    ? storageRef.slice(prefix.length)
    : storageRef.replace(/^b2:\/\/[^/]+\//, '');

  const authRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_get_download_authorization`, {
    method: 'POST',
    headers: {
      Authorization: auth.authorizationToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      bucketId,
      fileNamePrefix: objectPath,
      validDurationInSeconds: expiresInSeconds,
    }),
  });

  if (!authRes.ok) {
    throw new Error(`Backblaze B2 download auth failed (${authRes.status})`);
  }

  const { authorizationToken } = (await authRes.json()) as { authorizationToken: string };
  const encodedPath = objectPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  return `${auth.downloadUrl}/file/${bucketName}/${encodedPath}?Authorization=${encodeURIComponent(authorizationToken)}`;
}

export async function deleteFromB2(storageRef: string): Promise<void> {
  const { auth, bucketId, bucketName } = await authorizeB2();
  const prefix = `b2://${bucketName}/`;
  const objectPath = storageRef.startsWith(prefix)
    ? storageRef.slice(prefix.length)
    : storageRef.replace(/^b2:\/\/[^/]+\//, '');

  const listRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_list_file_names`, {
    method: 'POST',
    headers: {
      Authorization: auth.authorizationToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucketId, startFileName: objectPath, maxFileCount: 1 }),
  });

  if (!listRes.ok) return;
  const listData = (await listRes.json()) as {
    files: { fileName: string; fileId: string }[];
  };
  const match = listData.files.find((f) => f.fileName === objectPath);
  if (!match) return;

  await fetch(`${auth.apiUrl}/b2api/v2/b2_delete_file_version`, {
    method: 'POST',
    headers: {
      Authorization: auth.authorizationToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fileName: match.fileName, fileId: match.fileId }),
  }).catch(() => {});
}
