import React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-gray-100">
      <div className="w-64 bg-white shadow-md">
        <div className="p-4">
          <h1 className="text-2xl font-bold">Fractal Data</h1>
        </div>
        <nav className="mt-4">
          <a href="/dashboard/welcome" className="block p-2 text-gray-600 hover:bg-gray-200">Welcome</a>
          <a href="/dashboard/uploads" className="block p-2 text-gray-600 hover:bg-gray-200">Uploads</a>
          <a href="/dashboard/datasets" className="block p-2 text-gray-600 hover:bg-gray-200">Datasets</a>
          <a href="/dashboard/connectors" className="block p-2 text-gray-600 hover:bg-gray-200">Connectors</a>
          <a href="/dashboard/semantic-modeler" className="block p-2 text-gray-600 hover:bg-gray-200">Semantic Modeler</a>
          <a href="/dashboard/policies" className="block p-2 text-gray-600 hover:bg-gray-200">Policies</a>
          <a href="/dashboard/views" className="block p-2 text-gray-600 hover:bg-gray-200">Views</a>
          <a href="/dashboard/query-studio" className="block p-2 text-gray-600 hover:bg-gray-200">Query Studio</a>
          <a href="/dashboard/catalog" className="block p-2 text-gray-600 hover:bg-gray-200">Catalog</a>
          <a href="/dashboard/domains" className="block p-2 text-gray-600 hover:bg-gray-200">Domains</a>
          <a href="/dashboard/mcp" className="block p-2 text-gray-600 hover:bg-gray-200">MCP</a>
          <a href="/dashboard/monitoring" className="block p-2 text-gray-600 hover:bg-gray-200">Monitoring</a>
          <a href="/dashboard/audit" className="block p-2 text-gray-600 hover:bg-gray-200">Audit</a>
          <a href="/dashboard/ops" className="block p-2 text-gray-600 hover:bg-gray-200">Ops</a>
          <a href="/dashboard/deployments" className="block p-2 text-gray-600 hover:bg-gray-200">Deployments</a>
        </nav>
      </div>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
