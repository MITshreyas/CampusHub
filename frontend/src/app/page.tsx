import { Suspense } from "react";

type HealthResponse = {
  status: string;
  service: string;
  version: string;
  backend: string;
  database: string;
  ai: string;
};

async function getBackendHealth(): Promise<HealthResponse | null> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return null;
  }

  try {
    const response = await fetch(`${backendUrl}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as HealthResponse;
  } catch {
    return null;
  }
}

function BackendStatusFallback() {
  return (
    <div aria-live="polite">
      <div className="mt-5 flex items-center gap-3">
        <span className="h-3 w-3 rounded-full bg-slate-300" />
        <p className="font-medium text-slate-500">Checking backend status...</p>
      </div>
    </div>
  );
}

async function BackendStatus() {
  const health = await getBackendHealth();

  return (
    <div>
      <div className="mt-5 flex items-center gap-3">
        <span
          className={`h-3 w-3 rounded-full ${
            health?.status === "online" ? "bg-green-500" : "bg-red-500"
          }`}
        />
        <p className="font-medium">
          {health?.status === "online"
            ? "Rust backend connected"
            : "Backend disconnected"}
        </p>
      </div>

      {health && (
        <div className="mt-6 space-y-3 text-sm">
          <p>Service: {health.service}</p>
          <p>Version: {health.version}</p>
          <p>Backend: {health.backend}</p>
          <p>Database: {health.database}</p>
          <p>AI: {health.ai}</p>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 p-8 text-slate-900">
      <div className="mx-auto max-w-4xl py-16">
        <p className="mb-3 font-medium text-blue-600">
          YOUR ACADEMIC WORKSPACE
        </p>

        <h1 className="text-5xl font-bold tracking-tight">
          Campus<span className="text-blue-600">Hub</span>
        </h1>

        <p className="mt-4 text-lg text-slate-500">
          Your academic life, in one place.
        </p>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">System Status</h2>

          <Suspense fallback={<BackendStatusFallback />}>
            <BackendStatus />
          </Suspense>
        </div>

        <p className="mt-6 text-sm text-slate-400">
          CampusHub — Development Build v0.1
        </p>
      </div>
    </main>
  );
}
