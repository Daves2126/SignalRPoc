"use client"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, CheckCircle2, XCircle, Loader2, X } from "lucide-react"

interface Evidence {
  id: number
  title: string
  description: string
  type: string
  content: string
  createdAt: string
}

interface EvidenceViewerProps {
  evidence: Evidence | null
  isLoading: boolean
  lockFailedMessage?: string
  isLocked: boolean
  onAccept: () => void
  onReject: () => void
  onClose: () => void
}

export function EvidenceViewer({
  evidence,
  isLoading,
  lockFailedMessage,
  isLocked,
  onAccept,
  onReject,
  onClose,
}: EvidenceViewerProps) {
  if (!evidence) {
    return (
      <Card className="p-12 text-center border-2 border-dashed">
        <div className="space-y-3">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto opacity-50" />
          <div>
            <p className="text-muted-foreground font-medium">No evidence selected</p>
            <p className="text-xs text-muted-foreground mt-1">Select an evidence from the list to begin review</p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="p-6 space-y-6 border-2">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-pretty">{evidence.title}</h2>
            <div className="flex items-center gap-3 mt-3">
              <span className="px-3 py-1 bg-secondary text-secondary-foreground rounded-md text-sm font-medium">
                {evidence.type}
              </span>
              <span className="text-sm text-muted-foreground">
                {new Date(evidence.createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
          {isLocked && !lockFailedMessage && (
            <Button variant="ghost" size="icon" onClick={onClose} className="flex-shrink-0">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Description */}
        <div>
          <p className="text-muted-foreground text-sm leading-relaxed">{evidence.description}</p>
        </div>

        {/* Content Area */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Content</label>
          <div className="border rounded-lg p-4 bg-muted/30 min-h-[250px] max-h-[400px] overflow-auto">
            <p className="text-sm whitespace-pre-wrap leading-relaxed text-foreground/90">{evidence.content}</p>
          </div>
        </div>

        {/* Status Alerts */}
        {lockFailedMessage && (
          <Alert className="bg-destructive/10 border-destructive/30">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive text-sm ml-2">
              Cannot review. {lockFailedMessage} is currently reviewing this evidence.
            </AlertDescription>
          </Alert>
        )}

        {isLocked && !lockFailedMessage && (
          <Alert className="bg-success/10 border-success/30">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <AlertDescription className="text-success text-sm ml-2">
              You have acquired the lock for this evidence review.
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading || !isLocked || !!lockFailedMessage}
            className="flex-1 bg-transparent"
          >
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <X className="w-4 h-4 mr-2" />}
            Close
          </Button>
          <Button
            variant="destructive"
            onClick={onReject}
            disabled={isLoading || !isLocked || !!lockFailedMessage}
            className="flex-1"
          >
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
            Reject
          </Button>
          <Button onClick={onAccept} disabled={isLoading || !isLocked || !!lockFailedMessage} className="flex-1">
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            Accept
          </Button>
        </div>
      </Card>
    </div>
  )
}
