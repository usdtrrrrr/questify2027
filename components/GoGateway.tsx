'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Loader2, RefreshCw, Server } from 'lucide-react';
import {
  HEALTH_CHECK_TIMEOUT_MS,
  buildRedirectUrl,
  getCachedServer,
  parseForcedServerIndex,
  parseServerList,
  saveCachedServer,
  selectAliveServer,
} from '@/lib/gateway';

const RAW_SERVER_LIST = process.env.NEXT_PUBLIC_SERVER_LIST || '';

type GatewayStatus = 'routing' | 'redirecting' | 'all_down';

export function GoGateway() {
  const [status, setStatus] = useState<GatewayStatus>('routing');
  const [targetDisplay, setTargetDisplay] = useState<string>('');
  const [failedServers, setFailedServers] = useState<string[]>([]);
  const [configuredServers, setConfiguredServers] = useState<string[]>([]);
  const [attemptCount, setAttemptCount] = useState<number>(0);

  const runGateway = useCallback(async () => {
    const servers = parseServerList(RAW_SERVER_LIST);
    setConfiguredServers(servers);

    // Empty server list -> redirect directly to "/"
    if (servers.length === 0) {
      window.location.replace('/');
      return;
    }

    setStatus('routing');
    setFailedServers([]);
    setTargetDisplay('');

    const search = window.location.search;
    const params = new URLSearchParams(search);
    const forcedIndex = parseForcedServerIndex(params.get('s'), servers.length);
    const cachedUrl = forcedIndex === null ? getCachedServer(servers) : null;

    const result = await selectAliveServer(servers, {
      forcedIndex,
      cachedUrl,
      timeoutMs: HEALTH_CHECK_TIMEOUT_MS,
    });

    if (result.server) {
      saveCachedServer(result.server);
      const destination = buildRedirectUrl(result.server, search);
      setTargetDisplay(result.server);
      setStatus('redirecting');
      window.location.replace(destination);
      return;
    }

    setFailedServers(result.failed);
    setStatus('all_down');
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void runGateway();
  }, [runGateway, attemptCount]);

  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {status === 'all_down' ? (
            <AlertTriangle className="h-6 w-6 text-amber-600" />
          ) : (
            <Server className="h-6 w-6" />
          )}
        </div>

        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {status === 'all_down'
            ? 'Không thể kết nối máy chủ'
            : status === 'redirecting'
              ? 'Đang chuyển hướng...'
              : 'Đang kết nối máy chủ...'}
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          {status === 'all_down'
            ? `Đã kiểm tra ${failedServers.length} máy chủ nhưng chưa nhận được phản hồi trong 2 giây.`
            : status === 'redirecting'
              ? `Đang mở ${targetDisplay}`
              : 'Hệ thống đang chọn máy chủ ổn định nhất cho bạn.'}
        </p>

        {status !== 'all_down' ? (
          <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Vui lòng chờ trong giây lát</span>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => setAttemptCount((c) => c + 1)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Thử kết nối lại</span>
            </button>

            <a
              href="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <span>Về trang chủ hiện tại</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            {configuredServers.length > 0 && (
              <div className="pt-3 text-left">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Mở trực tiếp
                </p>
                <ul className="space-y-1.5">
                  {configuredServers.map((server, idx) => (
                    <li key={server}>
                      <a
                        href={buildRedirectUrl(
                          server,
                          typeof window !== 'undefined' ? window.location.search : ''
                        )}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:border-primary/40 hover:bg-slate-50"
                      >
                        <span className="truncate">
                          Server {idx + 1}: {server}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
