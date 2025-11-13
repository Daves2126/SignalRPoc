"use client"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Lock, AlertCircle, CheckCircle2 } from "lucide-react"

interface Evidence {
  id: number
  title: string
  description: string
  type: string
  createdAt: string
}

interface EvidenceStatus {
  lockedByUserId?: string
  lockedByUserName?: string
  isReviewingByOther: boolean
}

interface EvidenceListProps {
  evidences: Evidence[]
  selectedEvidenceId: number | null
  onSelectEvidence: (evidenceId: number) => void
  evidenceStatuses: Record<number, EvidenceStatus>
}

export function EvidenceList({ evidences, selectedEvidenceId, onSelectEvidence, evidenceStatuses }: EvidenceListProps) {
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold mb-1">Evidences</h2>
        <p className="text-xs text-muted-foreground">Click to review an evidence</p>
      </div>

      <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-2">
        {evidences.map((evidence) => {
          const status = evidenceStatuses[evidence.id]
          const isSelected = selectedEvidenceId === evidence.id
          const isLockedByOther = status?.isReviewingByOther

          return (
            <div key={evidence.id}>
              <Card
                className={`p-4 cursor-pointer transition-all border-2 ${
                  isSelected
                    ? "border-primary bg-primary/5 dark:bg-primary/10"
                    : "border-transparent hover:border-primary/30 hover:bg-muted/50"
                } ${isLockedByOther ? "opacity-60 cursor-not-allowed" : ""}`}
                onClick={() => !isLockedByOther && onSelectEvidence(evidence.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm truncate">{evidence.title}</h3>
                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                        {evidence.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{evidence.description}</p>
                    <p className="text-xs text-muted-foreground mt-2 font-medium">
                      {new Date(evidence.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  {/* Status indicators */}
                  {isSelected && !isLockedByOther && (
                    <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
                  )}
                  {isLockedByOther && <Lock className="w-5 h-5 text-warning flex-shrink-0 mt-1" />}
                </div>
              </Card>

              {/* Being reviewed alert */}
              {status?.isReviewingByOther && (
                <Alert className="mt-2 bg-warning/10 border-warning/30 py-2">
                  <AlertCircle className="h-3.5 w-3.5 text-warning" />
                  <AlertDescription className="text-warning text-xs ml-2">
                    Being reviewed by {status.lockedByUserName}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
