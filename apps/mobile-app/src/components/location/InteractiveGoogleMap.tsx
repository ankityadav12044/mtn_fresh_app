import React, { useRef, useEffect, useMemo } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { GOOGLE_MAPS_API_KEY, DEFAULT_COORDINATES } from '@/services/locationService';

interface InteractiveGoogleMapProps {
  initialLat?: number;
  initialLng?: number;
  onMapIdle: (lat: number, lng: number) => void;
  onDragStart?: () => void;
  targetCoords?: { lat: number; lng: number } | null;
}

export const InteractiveGoogleMap: React.FC<InteractiveGoogleMapProps> = ({
  initialLat = DEFAULT_COORDINATES.latitude,
  initialLng = DEFAULT_COORDINATES.longitude,
  onMapIdle,
  onDragStart,
  targetCoords,
}) => {
  const WebViewComponent = WebView as any;
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);
  const isMapReadyRef = useRef(false);
  const queuedPanRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastPannedRef = useRef<{ lat: number; lng: number } | null>(null);

  // Lock initial coordinates to mount-time only, so HTML is NEVER re-generated or reloaded on drag
  const initialCoordsRef = useRef({
    lat: targetCoords?.lat ?? initialLat,
    lng: targetCoords?.lng ?? initialLng,
  });

  // Generate Google Maps HTML shell ONCE — never reloads or resets
  const htmlContent = useMemo(() => {
    const startLat = initialCoordsRef.current.lat;
    const startLng = initialCoordsRef.current.lng;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #E2E8F0; }
    /* Hide default google controls for clean modern look */
    .gmnoprint, .gm-style-cc { display: none !important; }
  </style>
  <script src="https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places"></script>
</head>
<body>
  <div id="map"></div>
  <script>
    var map;
    var isDragging = false;
    var hasMovedOrPanned = false;

    function initMap() {
      var center = { lat: ${startLat}, lng: ${startLng} };
      map = new google.maps.Map(document.getElementById('map'), {
        center: center,
        zoom: 17,
        disableDefaultUI: true,
        gestureHandling: 'greedy',
        clickableIcons: false,
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'on' }] },
          { featureType: 'transit', stylers: [{ visibility: 'off' }] }
        ]
      });

      sendMsg({ type: 'MAP_READY' });

      map.addListener('dragstart', function() {
        isDragging = true;
        hasMovedOrPanned = true;
        sendMsg({ type: 'DRAG_START' });
      });

      map.addListener('idle', function() {
        if (!hasMovedOrPanned) {
          // Do not send premature idle event on initial map creation
          return;
        }
        var c = map.getCenter();
        sendMsg({
          type: 'IDLE',
          lat: c.lat(),
          lng: c.lng()
        });
        isDragging = false;
      });
    }

    function sendMsg(payload) {
      var str = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(str);
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(str, '*');
      }
    }

    function panToLocation(lat, lng) {
      hasMovedOrPanned = true;
      if (map) {
        map.panTo(new google.maps.LatLng(lat, lng));
        map.setZoom(17);
      }
    }

    window.panToLocation = panToLocation;
    window.addEventListener('message', function(e) {
      try {
        var d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (d && d.action === 'PAN_TO') {
          panToLocation(d.lat, d.lng);
        }
      } catch(err) {}
    });

    window.onload = initMap;
  </script>
</body>
</html>
    `;
  }, []);

  const sourceProp = useMemo(() => ({ html: htmlContent }), [htmlContent]);

  const dispatchPan = (lat: number, lng: number) => {
    if (Platform.OS === 'web') {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ action: 'PAN_TO', lat, lng }),
          '*'
        );
      }
    } else {
      webViewRef.current?.injectJavaScript(`
        if (typeof panToLocation === 'function') {
          panToLocation(${lat}, ${lng});
        }
        true;
      `);
    }
  };

  // Pan to target coordinates when updated from outside (e.g. search or GPS)
  useEffect(() => {
    if (targetCoords) {
      const last = lastPannedRef.current;
      if (
        last &&
        Math.abs(last.lat - targetCoords.lat) < 0.00001 &&
        Math.abs(last.lng - targetCoords.lng) < 0.00001
      ) {
        return;
      }
      lastPannedRef.current = targetCoords;

      if (isMapReadyRef.current) {
        dispatchPan(targetCoords.lat, targetCoords.lng);
      } else {
        queuedPanRef.current = targetCoords;
      }
    }
  }, [targetCoords]);

  // Handle messages from WebView
  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        isMapReadyRef.current = true;
        if (queuedPanRef.current) {
          const { lat, lng } = queuedPanRef.current;
          queuedPanRef.current = null;
          dispatchPan(lat, lng);
        }
      } else if (data.type === 'DRAG_START') {
        if (onDragStart) onDragStart();
      } else if (data.type === 'IDLE') {
        onMapIdle(data.lat, data.lng);
      }
    } catch (err) {
      console.warn('Map postMessage error:', err);
    }
  };

  // Web fallback using iframe
  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          srcDoc={htmlContent}
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebViewComponent
        ref={webViewRef}
        originWhitelist={['*']}
        source={sourceProp}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        onMessage={handleMessage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
});
