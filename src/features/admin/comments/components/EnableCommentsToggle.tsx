import React from 'react';
import { MessageSquare } from 'lucide-react';

interface EnableCommentsToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export const EnableCommentsToggle: React.FC<EnableCommentsToggleProps> = ({
  checked,
  onChange,
  disabled = false,
}) => {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 14px',
        borderRadius: '8px',
        border: '1px solid #DCE4EC',
        backgroundColor: '#F8FAFC',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <MessageSquare size={16} color="#0B2F52" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 500, color: '#0B2F52' }}>
            Enable Comments
          </div>
          <div style={{ fontSize: '12px', color: '#64748B' }}>
            {checked
              ? 'ON — Visitors can view approved comments and submit new ones for moderation.'
              : 'OFF — Public comment section is hidden on this post.'}
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Enable Comments"
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) onChange(!checked);
        }}
        style={{
          position: 'relative',
          width: '44px',
          height: '24px',
          borderRadius: '999px',
          border: 'none',
          backgroundColor: checked ? '#011F39' : '#CBD5E1',
          transition: 'background-color 160ms ease',
          cursor: disabled ? 'not-allowed' : 'pointer',
          flexShrink: 0,
          padding: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '3px',
            left: checked ? '23px' : '3px',
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            backgroundColor: checked ? '#FAD465' : '#FFFFFF',
            transition: 'left 160ms ease',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}
        />
      </button>
    </label>
  );
};
