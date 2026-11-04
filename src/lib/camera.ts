/**
 * Utility to forcefully shut down all camera hardware tracks
 * Ensures browser privacy indicator / camera LED turns OFF immediately.
 */
export function stopAllActiveCameraTracks() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  try {
    // 1. Query all video elements and stop their srcObject stream tracks
    const videos = document.querySelectorAll('video');
    videos.forEach((video) => {
      const stream = video.srcObject as MediaStream | null;
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch (e) {
            console.warn('Error stopping video track:', e);
          }
        });
      }
      video.srcObject = null;
      video.load();
    });

    // 2. Also inspect the qr reader container
    const readerContainer = document.getElementById('shuleride-qr-reader');
    if (readerContainer) {
      const containerVideos = readerContainer.querySelectorAll('video');
      containerVideos.forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        if (stream && typeof stream.getTracks === 'function') {
          stream.getTracks().forEach((track) => {
            try {
              track.stop();
            } catch (e) {}
          });
        }
        video.srcObject = null;
      });
    }
  } catch (err) {
    console.warn('Error in stopAllActiveCameraTracks:', err);
  }
}
