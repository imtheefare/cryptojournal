import { FhevmRelayerSDKType, FhevmWindowType } from "../types/fhevm";
import { SDK_CDN_URL } from "./constants";

type TraceType = (message?: unknown, ...optionalParams: unknown[]) => void;

// Type guards
export function isFhevmRelayerSDKType(
  obj: unknown,
  trace?: TraceType
): obj is FhevmRelayerSDKType {
  if (typeof obj !== "object" || obj === null) {
    trace?.("[isFhevmRelayerSDKType] obj is not an object");
    return false;
  }

  const relayerSDK = obj as Record<string, unknown>;

  if (typeof relayerSDK.initSDK !== "function") {
    trace?.("[isFhevmRelayerSDKType] initSDK is not a function");
    return false;
  }

  if (typeof relayerSDK.createInstance !== "function") {
    trace?.("[isFhevmRelayerSDKType] createInstance is not a function");
    return false;
  }

  if (typeof relayerSDK.SepoliaConfig !== "object" || relayerSDK.SepoliaConfig === null) {
    trace?.("[isFhevmRelayerSDKType] SepoliaConfig is not an object");
    return false;
  }

  return true;
}

export function isFhevmWindowType(
  window: any,
  trace?: TraceType
): window is Window & FhevmWindowType {
  if (!("relayerSDK" in window)) {
    trace?.("[isFhevmWindowType] relayerSDK not in window");
    return false;
  }

  return isFhevmRelayerSDKType(window.relayerSDK, trace);
}

/**
 * RelayerSDKLoader - Dynamically loads the FHEVM Relayer SDK from CDN
 */
export class RelayerSDKLoader {
  private _trace?: TraceType;

  constructor(options: { trace?: TraceType } = {}) {
    this._trace = options.trace;
  }

  /**
   * Check if the SDK is already loaded
   */
  public isLoaded(): boolean {
    if (typeof window === "undefined") {
      throw new Error("RelayerSDKLoader: can only be used in the browser.");
    }
    return isFhevmWindowType(window, this._trace);
  }

  /**
   * Load the FHEVM Relayer SDK from CDN
   */
  public load(): Promise<void> {
    console.log("[RelayerSDKLoader] Loading FHEVM Relayer SDK...");
    
    // Ensure this only runs in the browser
    if (typeof window === "undefined") {
      console.log("[RelayerSDKLoader] window === undefined");
      return Promise.reject(
        new Error("RelayerSDKLoader: can only be used in the browser.")
      );
    }

    // Check if already loaded
    if ("relayerSDK" in window) {
      if (!isFhevmRelayerSDKType(window.relayerSDK, this._trace)) {
        console.log("[RelayerSDKLoader] window.relayerSDK is invalid");
        throw new Error("RelayerSDKLoader: Unable to load FHEVM Relayer SDK");
      }
      console.log("[RelayerSDKLoader] SDK already loaded");
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      // Check if script is already in DOM
      const existingScript = document.querySelector(
        `script[src="${SDK_CDN_URL}"]`
      );
      
      if (existingScript) {
        console.log("[RelayerSDKLoader] Script already exists in DOM");
        if (!isFhevmWindowType(window, this._trace)) {
          reject(
            new Error(
              "RelayerSDKLoader: window object does not contain a valid relayerSDK object."
            )
          );
          return;
        }
        resolve();
        return;
      }

      // Create and load script
      const script = document.createElement("script");
      script.src = SDK_CDN_URL;
      script.type = "text/javascript";
      script.async = true;

      script.onload = () => {
        console.log("[RelayerSDKLoader] Script loaded successfully");
        if (!isFhevmWindowType(window, this._trace)) {
          console.log("[RelayerSDKLoader] Script loaded but window.relayerSDK is invalid");
          reject(
            new Error(
              `RelayerSDKLoader: Relayer SDK script has been successfully loaded from ${SDK_CDN_URL}, however, the window.relayerSDK object is invalid.`
            )
          );
          return;
        }
        resolve();
      };

      script.onerror = () => {
        console.log("[RelayerSDKLoader] Script failed to load");
        reject(
          new Error(
            `RelayerSDKLoader: Failed to load Relayer SDK from ${SDK_CDN_URL}`
          )
        );
      };

      console.log("[RelayerSDKLoader] Adding script to DOM...");
      document.head.appendChild(script);
    });
  }
}

/**
 * Singleton loader instance
 */
let loaderInstance: RelayerSDKLoader | null = null;

export function getRelayerSDKLoader(options?: { trace?: TraceType }): RelayerSDKLoader {
  if (!loaderInstance) {
    loaderInstance = new RelayerSDKLoader(options);
  }
  return loaderInstance;
}
