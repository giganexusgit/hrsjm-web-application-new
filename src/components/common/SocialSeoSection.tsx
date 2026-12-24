import React from 'react';
import { Globe, Share2 } from 'lucide-react';

interface SocialSeoSectionProps {
  seoTitle: string;
  seoDescription: string;
  onSeoTitleChange: (value: string) => void;
  onSeoDescriptionChange: (value: string) => void;
  fallbackTitle: string;
  fallbackDescription: string;
  previewImageUrl?: string | null;
  pathPrefix?: string;
}

export const SocialSeoSection: React.FC<SocialSeoSectionProps> = ({
  seoTitle,
  seoDescription,
  onSeoTitleChange,
  onSeoDescriptionChange,
  fallbackTitle,
  fallbackDescription,
  previewImageUrl,
  pathPrefix = 'hrsjm.org',
}) => {
  const effectiveTitle = (seoTitle || fallbackTitle || 'HRSJM - Human Rights and Social Justice Mission').trim();
  const effectiveDesc = (
    seoDescription ||
    fallbackDescription ||
    'Defending constitutional rights, legal aid, and social justice across India.'
  )
    .trim()
    .slice(0, 155);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-[#082654]" />
          <h3 className="text-sm font-semibold text-[#082654]">
            Social Media &amp; SEO Preview
          </h3>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          Optional — auto-fills from title &amp; description
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              SEO / Social Title
            </label>
            <input
              type="text"
              maxLength={255}
              value={seoTitle}
              onChange={(e) => onSeoTitleChange(e.target.value)}
              placeholder={fallbackTitle || 'Enter custom social sharing title'}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#082654] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              SEO / Social Description
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={seoDescription}
              onChange={(e) => onSeoDescriptionChange(e.target.value)}
              placeholder={
                fallbackDescription
                  ? fallbackDescription.slice(0, 155)
                  : 'Enter short description for WhatsApp, Facebook, LinkedIn & X'
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#082654] focus:outline-none"
            />
          </div>
        </div>

        {/* Live Open Graph Card Preview */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-600">
            WhatsApp / Facebook / LinkedIn Card Preview
          </span>
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shadow-2xs">
            <div className="h-32 bg-[#082654]/5 flex items-center justify-center overflow-hidden border-b border-slate-200">
              {previewImageUrl ? (
                <img
                  src={previewImageUrl}
                  alt={effectiveTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 text-xs gap-1">
                  <Globe className="w-5 h-5" />
                  <span>HRSJM Default Social Image</span>
                </div>
              )}
            </div>
            <div className="p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-wide font-semibold text-slate-400">
                {pathPrefix}
              </div>
              <div className="text-xs font-semibold text-[#082654] line-clamp-1">
                {effectiveTitle}
              </div>
              <div className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                {effectiveDesc}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
