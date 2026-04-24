function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-white/70 bg-white/80 px-8 py-10 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-amber-500" />
        <p className="text-sm font-medium tracking-[0.18em] text-slate-500 uppercase">
          {label}
        </p>
      </div>
    </div>
  )
}

export default LoadingSpinner
