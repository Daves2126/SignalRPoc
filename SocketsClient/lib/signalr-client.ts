import * as signalR from "@microsoft/signalr"

let connection: signalR.HubConnection | null = null

export async function initializeSignalRConnection(userId: string, userName: string) {
  if (connection) {
    return connection
  }

  const serverUrl = process.env.NEXT_PUBLIC_SIGNALR_URL || "http://localhost:5240"

  connection = new signalR.HubConnectionBuilder()
    .withUrl(`${serverUrl}/evidencehub`, {
      withCredentials: true,
      headers: {
        userId: userId,
        userName: userName,
      },
    })
    .withAutomaticReconnect([0, 0, 0, 1000, 3000, 5000, 10000])
    .withHubProtocol(new signalR.JsonHubProtocol())
    .configureLogging(signalR.LogLevel.Information)
    .build()

  connection.onreconnecting((error) => {
    console.log("[v0] SignalR reconnecting:", error?.message)
  })

  connection.onreconnected((connectionId) => {
    console.log("[v0] SignalR reconnected with connectionId:", connectionId)
  })

  connection.onclose((error) => {
    console.log("[v0] SignalR disconnected:", error?.message)
    connection = null
  })

  await connection.start()
  return connection
}

export function getSignalRConnection() {
  return connection
}

export async function disconnectSignalR() {
  if (connection) {
    await connection.stop()
    connection = null
  }
}

export async function tryAcquireEvidenceLock(evidenceId: number, userId: string, userName: string) {
  const conn = getSignalRConnection()
  if (conn?.state === signalR.HubConnectionState.Connected) {
    await conn.invoke("TryAcquireEvidenceLock", evidenceId, userId, userName)
  }
}

export async function releaseEvidenceLock(evidenceId: number, userId: string) {
  const conn = getSignalRConnection()
  if (conn?.state === signalR.HubConnectionState.Connected) {
    await conn.invoke("ReleaseEvidenceLock", evidenceId, userId)
  }
}
