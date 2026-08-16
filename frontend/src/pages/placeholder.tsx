import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '@/store/auth'
import { AppShell } from '@/components/layout/app-shell'

export function ProtectedLayout() {
  const token = useAuth((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return (
    <AppShell />
  )
}

export function PlaceholderPage({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-fg-muted">{hint || 'This module is part of the BizzNova PRD and is being built.'}</p>
    </div>
  )
}
