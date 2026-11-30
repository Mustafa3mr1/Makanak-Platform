import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UseFormReturn } from 'react-hook-form';
import { UploadCloud, Image as ImageIcon, X } from 'lucide-react';
import type { PropertyImageItemDto } from '@/shared/api/types';
import type { PropertyFormData } from './PropertyFormStep1Basic';
import { formatEgp, formatArea } from '@/shared/lib/formatters';

const MAX_IMAGES = 10;

export const PropertyFormStep3Photos: React.FC<{
  form: UseFormReturn<PropertyFormData>;
  files: File[];
  onFilesChange: (files: File[]) => void;
  existingImages?: PropertyImageItemDto[];
}> = ({ form, files, onFilesChange, existingImages = [] }) => {
  const { t, i18n } = useTranslation();
  const { watch } = form;
  const values = watch();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) =>
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(file)
        : ''
    );
    setPreviews(urls);
    return () => {
      urls.forEach((url) => {
        if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
      });
    };
  }, [files]);

  const handleSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    onFilesChange([...files, ...selected].slice(0, MAX_IMAGES));
    event.target.value = '';
  };

  const handleRemove = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-text-primary">
          {t('property.uploadImages')}
        </label>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleSelect}
        />
        <div
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-line hover:border-primary rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-blue-50/20"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-primary flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <span className="text-sm font-bold text-text-primary block">
            {t('property.clickToUpload')}
          </span>
          <span className="text-xs text-text-secondary mt-1 block">
            {t('property.maxImagesHelp')}
          </span>
        </div>
      </div>

      {/* Existing Photos (edit mode) */}
      {existingImages.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-semibold text-text-secondary block">
            {t('property.uploadedPhotosCount', { count: existingImages.length })}
          </span>
          <div className="flex flex-wrap gap-3">
            {existingImages.map((image) => (
              <div
                key={image.publicId}
                className="relative w-24 h-20 rounded-xl overflow-hidden border border-line"
              >
                <img src={image.url ?? undefined} alt="Property" className="w-full h-full object-cover" />
                {image.isPrimary && (
                  <span className="absolute bottom-1 inset-x-1 text-[9px] bg-primary text-white text-center rounded font-semibold py-0.5">
                    {t('property.primaryBadge')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Photo Previews */}
      {files.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-semibold text-text-secondary block">
            {t('property.uploadedPhotosCount', { count: files.length })}
          </span>
          <div className="flex flex-wrap gap-3">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="relative w-24 h-20 rounded-xl overflow-hidden border border-line group"
              >
                <img src={previews[index]} alt="Property" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="absolute top-1 end-1 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
                {index === 0 && existingImages.length === 0 && (
                  <span className="absolute bottom-1 inset-x-1 text-[9px] bg-primary text-white text-center rounded font-semibold py-0.5">
                    {t('property.primaryBadge')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review Summary */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-line space-y-3">
        <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-primary" />
          <span>{t('property.previewSummary')}</span>
        </h4>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-text-secondary block">Title:</span>
            <strong className="text-text-primary truncate block">{values.title || '—'}</strong>
          </div>
          <div>
            <span className="text-text-secondary block">Asking Price:</span>
            <strong className="text-primary font-bold">
              {formatEgp(values.price, i18n.language)}
            </strong>
          </div>
          <div>
            <span className="text-text-secondary block">Type:</span>
            <strong className="text-text-primary">
              {values.propertyType} ({values.listingType})
            </strong>
          </div>
          <div>
            <span className="text-text-secondary block">Specs:</span>
            <strong className="text-text-primary">
              {formatArea(values.areaSqm)} • {values.bedrooms || 0} Beds • {values.bathrooms || 0} Baths
            </strong>
          </div>
          <div className="col-span-2">
            <span className="text-text-secondary block">Location:</span>
            <strong className="text-text-primary truncate block">
              {values.address ? `${values.address}, ${values.city}` : values.city}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
