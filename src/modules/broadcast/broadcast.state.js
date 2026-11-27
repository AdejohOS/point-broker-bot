const broadcastStates = new Map();

export function setBroadcastState(adminId, data) {
  broadcastStates.set(adminId, data);
}

export function getBroadcastState(adminId) {
  return broadcastStates.get(adminId);
}

export function clearBroadcastState(adminId) {
  broadcastStates.delete(adminId);
}
