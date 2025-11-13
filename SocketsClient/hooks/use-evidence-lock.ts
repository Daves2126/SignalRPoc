"use client"

import { useEffect, useRef } from "react"
import { getSignalRConnection } from "@/lib/signalr-client"

export function useEvidenceLock(
  userId: string,
  onEvidenceLocked: (evidenceId: number, lockedByUserId: string, lockedByUserName: string) => void,
  onEvidenceLockFailed: (evidenceId: number, ownerName: string) => void,
  onEvidenceUnlocked: (evidenceId: number) => void,
) {
  const listenerSetupRef = useRef(false)

  useEffect(() => {
    const connection = getSignalRConnection()

    if (connection && !listenerSetupRef.current) {
      listenerSetupRef.current = true

      connection.on("EvidenceLocked", (evidenceId: number, lockedByUserId: string, lockedByUserName: string) => {
        onEvidenceLocked(evidenceId, lockedByUserId, lockedByUserName)
      })

      connection.on("EvidenceLockFailed", (evidenceId: number, ownerName: string) => {
        onEvidenceLockFailed(evidenceId, ownerName)
      })

      connection.on("EvidenceUnlocked", (evidenceId: number) => {
        onEvidenceUnlocked(evidenceId)
      })
    }

    return () => {
      // Cleanup
    }
  }, [userId, onEvidenceLocked, onEvidenceLockFailed, onEvidenceUnlocked])
}
