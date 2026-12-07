import React from 'react';
import { useRouter } from 'expo-router';
import { LoginScreen } from '@/components';

export default function LoginPage() {
  const router = useRouter();

  return (
    <LoginScreen
      onSuccess={() => {
        router.replace('/(tabs)');
      }}
    />
  );
}
