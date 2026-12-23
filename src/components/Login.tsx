import { motion } from 'motion/react'
import { ArrowRight, Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import { signIn } from '../lib/cloud'
import { Disc } from './Cover'
import { Button, Spinner } from './ui'

/** The only door into the app. The browser / iCloud Keychain can remember the password. */
export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(email, password)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 pt-[env(safe-area-inset-top)] pb-[max(env(safe-area-inset-bottom),24px)]">
      <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} className="mb-10 size-32">
        <Disc className="h-full w-full" spinning={busy} />
      </motion.div>
      <h1 className="font-serif text-6xl leading-none">Vinyl Collection</h1>
      <p className="mt-2 text-sm text-mute">Your collection, just for you.</p>

      <form onSubmit={submit} className="mt-10 w-full max-w-sm space-y-3">
        <div className="relative">
          <Mail size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-faint" />
          <input
            type="email"
            name="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="off"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-2xl bg-white/6 py-4 pr-4 pl-12 ring-1 ring-white/10 outline-none placeholder:text-faint focus:ring-accent/50"
          />
        </div>
        <div className="relative">
          <Lock size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-faint" />
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-2xl bg-white/6 py-4 pr-4 pl-12 ring-1 ring-white/10 outline-none placeholder:text-faint focus:ring-accent/50"
          />
        </div>
        <Button type="submit" disabled={busy || !email.includes('@') || !password} className="w-full py-3.5 text-[15px]">
          {busy ? <Spinner /> : <ArrowRight size={18} />} Sign in
        </Button>
        {error && <p className="pt-1 text-center text-sm text-hi">{error}</p>}
      </form>
    </div>
  )
}
