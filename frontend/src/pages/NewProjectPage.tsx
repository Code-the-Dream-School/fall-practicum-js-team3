import { useLayoutEffect } from 'react';
import App from '../App.tsx';
import { useDesignStore } from '../hooks/useDesignStore.ts';

export default function NewProjectPage() {
  const reset = useDesignStore((state) => state.reset);
  
  // Initialize a clean design before displaying the editor.
  useLayoutEffect(() => {
    reset();
  }, [reset]);

  return <App />;
}