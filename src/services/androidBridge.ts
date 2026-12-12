import { BatteryStatusState } from '../types/exam';

/**
 * Modul Bridge Native Android (WebView @JavascriptInterface & Capacitor Plugin)
 * Disimpan terpisah di balik layar untuk integrasi APK Android lintas versi (Android 7 - Android 17).
 *
 * Catatan Integrasi APK Android:
 * ------------------------------
 * 1. Jarak Aman Kamera Poni / Punch-Hole / Waterdrop (DisplayCutout):
 *    - Aktifkan `WindowCompat.setDecorFitsSystemWindows(window, false)` dan baca tinggi
 *      `windowInsets.displayCutout?.safeInsetTop` lalu ekspos melalui `getDisplayCutoutTopPx()`
 *      agar bar informasi atas tidak pernah tertutup kamera depan.
 * 2. Blokir Menu Konteks Salin/Tempel WebView:
 *    - Pasang `webView.setOnLongClickListener { true }` dan `webView.isLongClickable = false`
 *      saat sesi ujian aktif, serta override `Activity.onActionModeStarted` untuk langsung
 *      memanggil `mode.finish()` agar menu Salin / Tempel / Pilih Semua Android tidak muncul.
 * 3. Anti-Floating App, Multi-Window & Penguncian Bilah Status (Android 7 - Android 17):
 *    - Catatan Teknis Batasan Browser Web: Pada browser web biasa, sistem operasi Android
 *      membatasi halaman web sehingga bilah status (status bar) tetap dapat ditarik pengguna.
 *      Penguncian bilah status sepenuhnya agar tidak bisa ditarik saat alarm berbunyi maupun
 *      penguncian layar penuh lintas versi Android (Android 7–17) harus dilakukan pada lapisan
 *      native Android (WebView / Capacitor / Android Studio), karena browser web dibatasi OS:
 *      (a) Immersive Sticky Mode: `WindowCompat.getInsetsController(window, window.decorView)`
 *          dengan `systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`
 *          dan `hide(WindowInsetsCompat.Type.systemBars())`.
 *      (b) Lock Task Mode: panggil `startLockTask()` (Screen Pinning / Device Owner Kiosk)
 *          saat ujian dimulai dan `stopLockTask()` hanya ketika tombol Selesai ditekan.
 *      (c) AccessibilityService (opsional sesuai kebijakan sekolah & batasan OS Android):
 *          membantu menutup/mencegah panel notifikasi & recent apps pada perangkat non-Device-Owner.
 *      (d) AndroidManifest.xml & MainActivity.kt: `android:resizeableActivity="false"`,
 *          `android:supportsPictureInPicture="false"`, `FLAG_SECURE`, `HIDE_OVERLAY_WINDOWS`
 *          (Android 12+), `onMultiWindowModeChanged`, dan `onWindowFocusChanged`.
 * 4. Audio Alarm Ramah Pengguna:
 *    - Tidak mengunci tombol volume perangkat secara permanen sehingga pengguna tetap bisa
 *      menurunkan volume fisik saat alarm berbunyi, dan alarm berhenti sesuai durasi/kondisi.
 * 5. Struktur Aset Ikon Build APK Android (Android Studio / Capacitor):
 *    - Sumber utama ikon web & generator APK: `public/assets/app-icon.png` (1254x1254 PNG).
 *    - Saat build APK via Android Studio Image Asset Studio atau `@capacitor/assets`,
 *      hasilkan dan tempatkan ikon peluncur pada direktori `android/app/src/main/res/`:
 *      - `mipmap-mdpi/ic_launcher.png` & `ic_launcher_round.png` (48x48 px)
 *      - `mipmap-hdpi/ic_launcher.png` & `ic_launcher_round.png` (72x72 px)
 *      - `mipmap-xhdpi/ic_launcher.png` & `ic_launcher_round.png` (96x96 px)
 *      - `mipmap-xxhdpi/ic_launcher.png` & `ic_launcher_round.png` (144x144 px)
 *      - `mipmap-xxxhdpi/ic_launcher.png` & `ic_launcher_round.png` (192x192 px)
 *      - `mipmap-anydpi-v26/ic_launcher.xml` & `ic_launcher_round.xml` (Adaptive Icon >= Android 8)
 *      - `drawable/ic_launcher_background.xml` (`#F5DEC0`) & `mipmap-xxxhdpi/ic_launcher_foreground.png` (432x432 px)
 */

export const ANDROID_APK_ICON_STRUCTURE = {
  sourceAsset: 'public/assets/app-icon.png',
  adaptiveBackgroundHex: '#F5DEC0',
  mipmapTargets: [
    { density: 'mdpi', sizePx: 48, path: 'android/app/src/main/res/mipmap-mdpi/ic_launcher.png' },
    { density: 'hdpi', sizePx: 72, path: 'android/app/src/main/res/mipmap-hdpi/ic_launcher.png' },
    { density: 'xhdpi', sizePx: 96, path: 'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png' },
    { density: 'xxhdpi', sizePx: 144, path: 'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png' },
    { density: 'xxxhdpi', sizePx: 192, path: 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png' },
  ],
  adaptiveXml: [
    'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
  ],
} as const;

export interface NativeAndroidExamInterface {
  getBatteryLevel?: () => number;
  isBatteryCharging?: () => boolean;
  getDisplayCutoutTopPx?: () => number;
  startExamLockMode?: () => void;
  stopExamLockMode?: () => void;
  setExamSelectionBlocked?: (blocked: boolean) => void;
  hasOverlayRisk?: () => boolean;
  isInMultiWindowMode?: () => boolean;
  collapseStatusBar?: () => void;
}

declare global {
  interface Window {
    AndroidExamBridge?: NativeAndroidExamInterface;
    onAndroidBackPressed?: () => void;
    onAndroidHomeOrRecentPressed?: () => void;
    onAndroidFloatingAppDetected?: (source?: string) => void;
    onAndroidMultiWindowDetected?: () => void;
    onAndroidStatusBarPulled?: () => void;
    onAndroidLockTaskExited?: () => void;
  }
}

export const isNativeBridgeAvailable = (): boolean => {
  return typeof window !== 'undefined' && Boolean(window.AndroidExamBridge);
};

export function getNativeCutoutTopInsetPx(): number {
  if (window.AndroidExamBridge?.getDisplayCutoutTopPx) {
    const val = window.AndroidExamBridge.getDisplayCutoutTopPx();
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  }
  return 0;
}

export async function readBatteryStatus(): Promise<BatteryStatusState> {
  if (window.AndroidExamBridge?.getBatteryLevel) {
    const level = window.AndroidExamBridge.getBatteryLevel();
    const charging = Boolean(window.AndroidExamBridge.isBatteryCharging?.());
    return {
      levelPercent: Math.max(0, Math.min(100, Math.round(level))),
      charging,
      source: 'native_bridge',
    };
  }

  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{
      level: number;
      charging: boolean;
    }>;
  };
  if (typeof nav.getBattery === 'function') {
    try {
      const battery = await nav.getBattery();
      return {
        levelPercent: Math.round(battery.level * 100),
        charging: battery.charging,
        source: 'web_battery_api',
      };
    } catch {
      // Lanjut ke fallback simulasi
    }
  }

  return {
    levelPercent: 86,
    charging: false,
    source: 'simulated_fallback',
  };
}

export async function enterProtectedExamScreen(enforceFullscreen: boolean): Promise<void> {
  if (window.AndroidExamBridge?.startExamLockMode) {
    window.AndroidExamBridge.startExamLockMode();
  }
  if (window.AndroidExamBridge?.setExamSelectionBlocked) {
    window.AndroidExamBridge.setExamSelectionBlocked(true);
  }
  if (window.AndroidExamBridge?.collapseStatusBar) {
    window.AndroidExamBridge.collapseStatusBar();
  }

  if (enforceFullscreen && document.documentElement.requestFullscreen) {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Memerlukan gesture langsung pada beberapa browser
    }
  }
}

export async function exitProtectedExamScreen(): Promise<void> {
  if (window.AndroidExamBridge?.setExamSelectionBlocked) {
    window.AndroidExamBridge.setExamSelectionBlocked(false);
  }
  if (window.AndroidExamBridge?.stopExamLockMode) {
    window.AndroidExamBridge.stopExamLockMode();
  }
  if (document.fullscreenElement && document.exitFullscreen) {
    try {
      await document.exitFullscreen();
    } catch {
      // Abaikan
    }
  }
}

export function checkNativeFloatingOrMultiWindowRisk(): boolean {
  if (window.AndroidExamBridge?.hasOverlayRisk?.()) {
    return true;
  }
  if (window.AndroidExamBridge?.isInMultiWindowMode?.()) {
    return true;
  }
  return false;
}
