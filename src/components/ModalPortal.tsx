import React from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: React.ReactNode;
  themeAdapt?: boolean;
}

export const ModalPortal: React.FC<ModalPortalProps> = ({ children, themeAdapt = false }) => {
  if (typeof document === 'undefined') return null;
  const content = themeAdapt ? <div className="theme-adapt">{children}</div> : children;
  return createPortal(content, document.body);
};
