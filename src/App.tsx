/// <reference types="w3c-web-usb" />
import { useState } from "react";
import { Adb } from "@yume-chan/adb";
import {
  AdbDaemonWebUsbDeviceManager,
} from "@yume-chan/adb-daemon-webusb";
import { AdbDaemonTransport } from "@yume-chan/adb";
import AdbWebCryptoCredentialManager from "@yume-chan/adb-credential-web";


function App() {
  const [adb, setAdb] = useState<Adb | null>(null);
  const [status, setStatus] = useState("Not connected");
  const [deviceInfo, setDeviceInfo] = useState<Record<string, string> | null>(null);

  // 🔌 Connect Android device via WebUSB
  async function connectDevice() {
    try {
      setStatus("🔄 Requesting device...");

      const manager = AdbDaemonWebUsbDeviceManager.BROWSER;
      if (!manager) throw new Error("WebUSB not supported (use Chrome or Edge).");

      const device = await manager.requestDevice();
      if (!device) throw new Error("No device selected");

      setStatus("🔌 Connecting to ADB...");

      // 1️⃣ Connect
      const connection = await device.connect();

      // 2️⃣ Auth handshake
      const credentialStore = new AdbWebCryptoCredentialManager("default");
      const transport = await AdbDaemonTransport.authenticate({
        serial: device.serial ?? "unknown",
        connection,
        credentialStore,
      });

      // 3️⃣ Create Adb instance
      const adbInstance = new Adb(transport);
      setAdb(adbInstance);

      setStatus("✅ Connected — Fetching device info...");

      // 4️⃣ Fetch device info
      const model = await adbInstance.getProp("ro.product.model");
      const manufacturer = await adbInstance.getProp("ro.product.manufacturer");
      const release = await adbInstance.getProp("ro.build.version.release");
      const sdk = await adbInstance.getProp("ro.build.version.sdk");

      setDeviceInfo({
        Model: model,
        Manufacturer: manufacturer,
        "Android Version": release,
        SDK: sdk,
        Serial: device.serial ?? "Unknown",
      });

      setStatus(`✅ Connected to ${manufacturer} ${model}`);
    } catch (e) {
      console.error("❌ Connection failed:", e);
      setStatus("❌ Connection failed — see console for details");
    }
  }

  return (
    <div style={{ textAlign: "center", marginTop: "2rem", padding: "1rem" }}>
      <h2>📱 Android Web ADB Connection</h2>

      <p
        style={{
          fontWeight: "bold",
          margin: "1rem 0",
          color: status.includes("❌")
            ? "#dc3545"
            : status.includes("✅")
              ? "#28a745"
              : "#333",
        }}
      >
        {status}
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <button
          onClick={connectDevice}
          disabled={!!adb}
          style={{
            padding: "0.5rem 1rem",
            cursor: adb ? "not-allowed" : "pointer",
            opacity: adb ? 0.5 : 1,
          }}
        >
          🔌 Connect Device
        </button>

        <button
          onClick={connectDevice}
          disabled={!adb}
          style={{
            padding: "0.5rem 1rem",
            cursor: !adb ? "not-allowed" : "pointer",
            opacity: !adb ? 0.5 : 1,
          }}
        >
          🔌 Disconnect
        </button>
      </div>

      {deviceInfo && (
        <div
          style={{
            margin: "0 auto",
            maxWidth: "400px",
            textAlign: "left",
            border: "1px solid #ddd",
            borderRadius: "8px",
            padding: "1rem",
            backgroundColor: "#fafafa",
          }}
        >
          <h3 style={{ textAlign: "center" }}>📋 Device Info</h3>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {Object.entries(deviceInfo).map(([key, value]) => (
              <li key={key} style={{ marginBottom: "0.5rem" }}>
                <strong>{key}:</strong> {value}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;
