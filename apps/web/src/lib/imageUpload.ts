export function compressReceiptImage(
  file: File,
  onSuccess: (dataUrl: string, fileName: string) => void,
  onError: (message: string) => void,
) {
  if (file.size > 8 * 1024 * 1024) {
    onError('File size must be under 8MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxW = 1200;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onSuccess(canvas.toDataURL('image/jpeg', 0.78), file.name);
      }
    };
    img.src = String(reader.result);
  };
  reader.readAsDataURL(file);
}
