import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";

/** Online unless the device reports no connection or no internet access. Unknown states count as online so a request is still attempted. */
export function isOnlineState(state: NetInfoState): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

export async function checkOnline(): Promise<boolean> {
  try {
    return isOnlineState(await NetInfo.fetch());
  } catch (error) {
    console.warn("Could not read the network state", error);
    return true;
  }
}

/** Calls the listener whenever the connection changes. Returns a function that stops listening. */
export function subscribeToNetwork(listener: (online: boolean) => void): () => void {
  return NetInfo.addEventListener((state) => {
    listener(isOnlineState(state));
  });
}
