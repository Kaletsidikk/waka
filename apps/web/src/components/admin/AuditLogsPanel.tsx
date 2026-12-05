'use client';

import { useI18n } from '@/lib/i18n';

export interface AuditLogItem {
  id: string;
  action: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
  } | null;
}

export function AuditLogsPanel({ logs }: { logs: AuditLogItem[] }) {
  const { t } = useI18n();
  return (
    <div className="waka-manuscript-card overflow-hidden rounded-2xl">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
          <tr>
            <th className="px-5 py-3.5">{t.admin.audit.colTime}</th>
            <th className="px-5 py-3.5">{t.admin.audit.colAction}</th>
            <th className="px-5 py-3.5">{t.admin.audit.colActor}</th>
            <th className="px-5 py-3.5">{t.admin.audit.colIp}</th>
            <th className="px-5 py-3.5">{t.admin.audit.colDetails}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5DFD0]/70">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-[#626862]">
                {t.admin.audit.empty}
              </td>
            </tr>
          ) : (
            logs.map((log) => (
              <tr key={log.id} className="transition hover:bg-[#FAF8F2]/60">
                <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#626862]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-block rounded-lg bg-[#F3ECDC] px-2.5 py-1 font-mono text-xs font-medium text-[#244C3A]">
                    {log.action}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-[#292D29]">
                  {log.user ? `${log.user.fullName} (${log.user.email})` : 'System / Anonymous'}
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-[#626862]">
                  {log.ipAddress || '—'}
                </td>
                <td className="max-w-xs truncate px-5 py-3.5 font-mono text-xs text-[#626862]">
                  {log.metadata ? JSON.stringify(log.metadata) : '—'}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
