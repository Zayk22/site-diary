'use client';

import { Button } from '@/components/ui/Button';
import { CopyIcon, SendIcon, ShareIcon } from '@/components/ui/Icons';

export interface SendButtonsProps {
  /** True where the device can share files. The Share button is only drawn then. */
  canShare: boolean;
  /** True while the share sheet is being prepared or is open. */
  sharing: boolean;
  onWhatsApp: () => void;
  onCopy: () => void;
  onShare: () => void;
}

/**
 * The send buttons: Open in WhatsApp (yellow) full width, then Copy report and,
 * only where it works, Share with photos side by side.
 */
export function SendButtons({ canShare, sharing, onWhatsApp, onCopy, onShare }: SendButtonsProps) {
  return (
    <div className="send-buttons">
      <Button variant="primary" block onClick={onWhatsApp}>
        <span className="photo-add-label">
          <SendIcon />
          Send on WhatsApp
        </span>
      </Button>
      <div className={canShare ? 'send-row send-row-two' : 'send-row'}>
        <Button block onClick={onCopy}>
          <span className="photo-add-label">
            <CopyIcon />
            Copy report
          </span>
        </Button>
        {canShare ? (
          <Button block onClick={onShare} disabled={sharing} disabledWord="Please wait">
            <span className="photo-add-label">
              <ShareIcon />
              Share with photos
            </span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
