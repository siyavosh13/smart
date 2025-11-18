export default function Navbar() {
  return (
    <header className="bg-white border-b border-gray-200">
      <div className="container-page flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand/10 grid place-items-center">
            <span className="text-brand font-bold">A</span>
          </div>
          <h1 className="text-xl font-semibold text-brand">AnishoDataVision</h1>
        </div>
        <small className="text-gray-500">Data Intelligence Dashboard</small>
      </div>
    </header>
  );
}
