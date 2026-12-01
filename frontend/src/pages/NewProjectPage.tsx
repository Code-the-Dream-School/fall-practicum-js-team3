import { useEffect, useState } from 'react';
import App from '../App.tsx';
import { useDesignStore } from '../hooks/useDesignStore.ts';

export default function NewProjectPage() {
  const reset = useDesignStore((state) => state.reset);
  const [isReady, setIsReady] = useState(false);

  // Initialize a clean design when opening a new project.
  useEffect(() => {
    reset();
    setIsReady(true);
  }, [reset]);

  if (!isReady) return null;

  return <App />;
}