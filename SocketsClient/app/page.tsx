"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { EvidenceList } from "@/components/evidence-list"
import { EvidenceViewer } from "@/components/evidence-viewer"
import {
  initializeSignalRConnection,
  tryAcquireEvidenceLock,
  releaseEvidenceLock,
  disconnectSignalR,
} from "@/lib/signalr-client"
import { useEvidenceLock } from "@/hooks/use-evidence-lock"
import { useToast } from "@/hooks/use-toast"

interface Evidence {
  id: number
  title: string
  description: string
  type: string
  content: string
  createdAt: string
}

interface EvidenceStatus {
  lockedByUserId?: string
  lockedByUserName?: string
  isReviewingByOther: boolean
}

// Mock evidences data
const mockEvidences: Evidence[] = [
  {
    id: 1,
    title: "Financial Report Q4 2024",
    description: "Quarterly financial summary and analysis",
    type: "Document",
    content:
      "Financial data and analysis showing quarterly performance metrics, revenue trends, and budget allocation...",
    createdAt: "2024-01-15",
  },
  {
    id: 2,
    title: "Email Correspondence",
    description: "Chain of emails regarding contract negotiation",
    type: "Email",
    content:
      "Subject: Contract Discussion\n\nDear Team,\n\nFollowing up on our previous discussion regarding the contract terms...",
    createdAt: "2024-01-14",
  },
  {
    id: 3,
    title: "Meeting Minutes",
    description: "Notes from executive meeting on policy changes",
    type: "Meeting Notes",
    content:
      "Meeting Date: January 10, 2024\nAttendees: Leadership Team\n\nKey Decisions:\n1. Policy update approved\n2. New procedures implemented...",
    createdAt: "2024-01-10",
  },
  {
    id: 4,
    title: "System Access Logs",
    description: "Server access logs for security audit",
    type: "Log",
    content:
      "[2024-01-15 10:30:45] User login: admin\n[2024-01-15 10:31:12] Database query executed\n[2024-01-15 10:32:00] File access: financial_data.xlsx...",
    createdAt: "2024-01-12",
  },
  {
    id: 5,
    title: "Compliance Report",
    description: "Annual compliance certification",
    type: "Report",
    content:
      "This report certifies that our organization maintains compliance with all applicable regulations and standards...",
    createdAt: "2024-01-11",
  },
]

export default function Home() {
  // Defer generation of random IDs to client after mount to avoid
  // server/client hydration mismatches.
  const [userId, setUserId] = useState<string | null>(null)
  const [userName, setUserName] = useState<string>("")

  const [evidences] = useState<Evidence[]>(mockEvidences)
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<number | null>(null)
  const [evidenceStatuses, setEvidenceStatuses] = useState<Record<number, EvidenceStatus>>({})
  const [lockFailedMessage, setLockFailedMessage] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const userIdRef = useRef<string | null>(userId)

  // Generate client-only IDs after mount to ensure server and client
  // render the same initial HTML (empty values) and avoid hydration errors.
  useEffect(() => {
    if (!userId) {
      const generated = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        const v = c === "x" ? r : (r & 0x3) | 0x8
        return v.toString(16)
      })
      setUserId(generated)
    }

    if (!userName) {
      setUserName(`Reviewer-${Math.floor(Math.random() * 10000)}`)
    }
  }, [userId, userName])

  // Keep the ref in sync with the generated userId
  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  // Initialize SignalR connection once we have generated client-only IDs.
  useEffect(() => {
    if (!userId || !userName) return

    async function connectSignalR() {
      try {
        console.log("[v0] Attempting SignalR connection...")
        await initializeSignalRConnection(userId, userName)
        console.log("[v0] SignalR connection successful")
        setIsConnected(true)
        toast({
          title: "Connected",
          description: `Logged in as ${userName}`,
        })
      } catch (error) {
        console.error("[v0] SignalR connection failed:", error)
        toast({
          title: "Connection Error",
          description: "Failed to connect to server. Make sure the server is running on http://localhost:5240",
          variant: "destructive",
        })
      }
    }

    connectSignalR()

    return () => {
      disconnectSignalR()
    }
  }, [userId, userName, toast])

  const handleEvidenceLocked = useCallback((evidenceId: number, lockedByUserId: string, lockedByUserName: string) => {
    setEvidenceStatuses((prev) => ({
      ...prev,
      [evidenceId]: {
        isReviewingByOther: lockedByUserId !== userIdRef.current,
        lockedByUserId,
        lockedByUserName,
      },
    }))
  }, [])

  const handleEvidenceLockFailed = useCallback(
    (evidenceId: number, ownerName: string) => {
      setLockFailedMessage(ownerName)
      setSelectedEvidenceId(null)
      toast({
        title: "Lock Failed",
        description: `${ownerName} is already reviewing this evidence`,
        variant: "destructive",
      })
    },
    [toast],
  )

  const handleEvidenceUnlocked = useCallback((evidenceId: number) => {
    setEvidenceStatuses((prev) => ({
      ...prev,
      [evidenceId]: {
        isReviewingByOther: false,
      },
    }))
  }, [])

  useEvidenceLock(userId, handleEvidenceLocked, handleEvidenceLockFailed, handleEvidenceUnlocked)

  const handleSelectEvidence = useCallback(
    async (evidenceId: number) => {
      // Release previous evidence lock if any
      if (selectedEvidenceId && selectedEvidenceId !== evidenceId) {
        await releaseEvidenceLock(selectedEvidenceId, userId)
      }

      setSelectedEvidenceId(evidenceId)
      setLockFailedMessage(null)
      setIsLoading(true)

      try {
        await tryAcquireEvidenceLock(evidenceId, userId, userName)
        // Update status to show current user has locked it
        setEvidenceStatuses((prev) => ({
          ...prev,
          [evidenceId]: {
            isReviewingByOther: false,
            lockedByUserId: userId,
            lockedByUserName: userName,
          },
        }))
      } finally {
        setIsLoading(false)
      }
    },
    [selectedEvidenceId, userId, userName],
  )

  const handleAcceptEvidence = useCallback(async () => {
    if (!selectedEvidenceId) return

    setIsLoading(true)
    try {
      await releaseEvidenceLock(selectedEvidenceId, userId)
      setSelectedEvidenceId(null)
      setLockFailedMessage(null)
      toast({
        title: "Success",
        description: "Evidence accepted and released",
      })
    } finally {
      setIsLoading(false)
    }
  }, [selectedEvidenceId, userId, toast])

  const handleRejectEvidence = useCallback(async () => {
    if (!selectedEvidenceId) return

    setIsLoading(true)
    try {
      await releaseEvidenceLock(selectedEvidenceId, userId)
      setSelectedEvidenceId(null)
      setLockFailedMessage(null)
      toast({
        title: "Success",
        description: "Evidence rejected and released",
      })
    } finally {
      setIsLoading(false)
    }
  }, [selectedEvidenceId, userId, toast])

  const handleCloseEvidence = useCallback(async () => {
    if (selectedEvidenceId) {
      await releaseEvidenceLock(selectedEvidenceId, userId)
    }
    setSelectedEvidenceId(null)
    setLockFailedMessage(null)
  }, [selectedEvidenceId, userId])

  const selectedEvidence = evidences.find((e) => e.id === selectedEvidenceId) || null
  const isEvidenceLocked = selectedEvidenceId && !lockFailedMessage

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/5">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-8 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-pretty">Evidence Review</h1>
              <p className="text-muted-foreground mt-1">Real-time collaborative evidence analysis system</p>
            </div>
            <div className="flex items-center gap-3">
              <div className={`h-3 w-3 rounded-full ${isConnected ? "bg-success animate-pulse" : "bg-destructive"}`} />
              <span className="text-sm font-medium">{isConnected ? "Connected" : "Disconnected"}</span>
            </div>
          </div>
          <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2 w-fit">
            Reviewer: <span className="font-semibold text-foreground">{userName}</span>
          </div>
        </div>

        {!isConnected && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-sm font-semibold text-amber-700 dark:text-amber-400 mb-2">Not Connected to Server</p>
            <p className="text-sm text-amber-600 dark:text-amber-300 mb-3">
              This preview cannot connect to localhost. To use the app:
            </p>
            <ol className="text-sm text-amber-600 dark:text-amber-300 space-y-1 ml-4 list-decimal">
              <li>Click the three dots menu (top right) and select "Download ZIP"</li>
              <li>Extract the project and install dependencies</li>
              <li>
                Run the project locally with <code className="bg-amber-500/20 px-2 py-1 rounded">npm run dev</code>
              </li>
              <li>Make sure your C# server is running on http://localhost:5240</li>
              <li>Open http://localhost:3000 in your browser</li>
            </ol>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Evidence List - Left Sidebar */}
          <div className="lg:col-span-1">
            <EvidenceList
              evidences={evidences}
              selectedEvidenceId={selectedEvidenceId}
              onSelectEvidence={handleSelectEvidence}
              evidenceStatuses={evidenceStatuses}
            />
          </div>

          {/* Evidence Viewer - Main Content */}
          <div className="lg:col-span-2">
            <EvidenceViewer
              evidence={selectedEvidence}
              isLoading={isLoading}
              lockFailedMessage={lockFailedMessage || undefined}
              isLocked={!!isEvidenceLocked}
              onAccept={handleAcceptEvidence}
              onReject={handleRejectEvidence}
              onClose={handleCloseEvidence}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
