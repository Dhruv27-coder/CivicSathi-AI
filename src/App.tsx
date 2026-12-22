import { Landmark } from 'lucide-react'

function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center text-slate-900">
      <Landmark aria-hidden="true" className="size-10 text-emerald-700" />
      <h1 className="text-3xl font-bold tracking-tight">CivicSathi AI</h1>
      <p className="max-w-md text-slate-600">
        Project initialised. The application will be built in the next phase.
      </p>
    </main>
  )
}

export default App
