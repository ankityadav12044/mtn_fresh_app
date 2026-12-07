import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Keyboard, LayoutChangeEvent, Platform, ScrollView } from 'react-native';

/**
 * Tracks soft keyboard height and scrolls the active focused input
 * cleanly into view inside full-screen or bottom-sheet modals.
 */
export function useKeyboardScroll(isActive: boolean, topMargin = 20) {
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fieldOffsetsRef = useRef<Record<string, number>>({});
  const focusedKeyRef = useRef<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const scrollToKey = useCallback(
    (key: string | null) => {
      if (!key) return;
      const y = fieldOffsetsRef.current[key];
      if (typeof y === 'number') {
        setTimeout(() => {
          scrollViewRef.current?.scrollTo({
            y: Math.max(0, y - topMargin),
            animated: true,
          });
        }, 120);
      }
    },
    [topMargin]
  );

  useEffect(() => {
    if (!isActive) {
      setKeyboardHeight(0);
      focusedKeyRef.current = null;
      return;
    }

    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvt, (e) => {
      const h = e?.endCoordinates?.height || 0;
      setKeyboardHeight(h);
      if (focusedKeyRef.current) {
        scrollToKey(focusedKeyRef.current);
      }
    });

    const hideSub = Keyboard.addListener(hideEvt, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [isActive, scrollToKey]);

  const onFieldLayout = useCallback(
    (key: string) => (e: LayoutChangeEvent) => {
      fieldOffsetsRef.current[key] = e.nativeEvent.layout.y;
    },
    []
  );

  const onFieldFocus = useCallback(
    (key: string) => () => {
      focusedKeyRef.current = key;
      scrollToKey(key);
    },
    [scrollToKey]
  );

  return {
    scrollViewRef,
    keyboardHeight,
    onFieldLayout,
    onFieldFocus,
  };
}
