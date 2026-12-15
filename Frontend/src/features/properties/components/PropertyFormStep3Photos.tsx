
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPropertyTypeLabel } from '../utils';
import { UseFormReturn } from 'react-hook-form';
import {
  UploadCloud,
  Image as ImageIcon,
  X,
  Images,
  CheckCircle2,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
} from 'lucide-react';

import type { PropertyImageItemDto } from '@/shared/api/types';
import { getImageUrl } from '@/shared/api/env';
import type { PropertyFormData } from './PropertyFormStep1Basic';
import { formatEgp, formatArea } from '@/shared/lib/formatters';

const MAX_IMAGES = 10;

export const PropertyFormStep3Photos: React.FC<{
  form: UseFormReturn<PropertyFormData>;
  files: File[];
  onFilesChange: (files: File[]) => void;
  existingImages?: PropertyImageItemDto[];
  onSetPrimaryExistingImage?: (imagePublicId: string) => void;
  onDeleteExistingImage?: (imagePublicId: string) => void;
  busyImageId?: string | null;
}> = ({
  form,
  files,
  onFilesChange,
  existingImages = [],
  onSetPrimaryExistingImage,
  onDeleteExistingImage,
  busyImageId,
}) => {
  const { t, i18n } = useTranslation();
  const { watch } = form;

  const values = watch();
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);

  const isRTL = i18n.dir() === 'rtl';
  const remainingImages = Math.max(0, MAX_IMAGES - existingImages.length - files.length);

  useEffect(() => {
    const urls = files.map((file) =>
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(file)
        : ''
    );

    setPreviews(urls);

    return () => {
      urls.forEach((url) => {
        if (
          url &&
          typeof URL.revokeObjectURL === 'function'
        ) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [files]);

  const handleSelect = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = Array.from(event.target.files ?? []);
    const allowedFiles = selected.slice(0, remainingImages);

    if (allowedFiles.length > 0) {
      onFilesChange([...files, ...allowedFiles]);
    }

    event.target.value = '';
  };

  const handleRemove = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  const summaryItems = [
    {
      label: isRTL ? 'عنوان العقار' : 'Property Title',
      value: values.title || '—',
      icon: <ImageIcon size={16} />,
    },
    {
      label: isRTL ? 'السعر المطلوب' : 'Asking Price',
      value: formatEgp(values.price, i18n.language),
      icon: null,
      highlight: true,
    },
    {
      label: isRTL ? 'نوع العقار' : 'Property Type',
      value: `${getPropertyTypeLabel(values.propertyType, t) || '—'} (${values.listingType || '—'})`,
      icon: null,
    },
    {
      label: isRTL ? 'المساحة والغرف' : 'Specifications',
      value: (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <Maximize2 size={13} />
            {formatArea(values.areaSqm)}
          </span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1">
            <BedDouble size={13} />
            {values.bedrooms || 0}
          </span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1">
            <Bath size={13} />
            {values.bathrooms || 0}
          </span>
        </span>
      ),
      icon: null,
    },
    {
      label: isRTL ? 'الموقع' : 'Location',
      value: values.address
        ? `${values.address}${values.city ? `, ${values.city}` : ''}`
        : values.city || '—',
      icon: <MapPin size={16} />,
      fullWidth: true,
    },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-7">
      {/* Heading */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Images size={23} />
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-slate-800">
            {isRTL ? 'صور العقار' : 'Property Photos'}
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {isRTL
              ? 'أضف صورًا واضحة وجذابة لمساعدة المشترين والمستأجرين على اكتشاف عقارك.'
              : 'Add clear and attractive photos to help buyers and tenants discover your property.'}
          </p>
        </div>
      </div>

      {/* Upload Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-extrabold text-slate-800">
              {t('property.uploadImages')}
            </h4>

            <p className="mt-1 text-xs text-slate-500">
              {isRTL
                ? 'اختر أفضل الصور التي تعرض تفاصيل عقارك.'
                : 'Choose the best photos showcasing your property.'}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600">
            {existingImages.length + files.length} / {MAX_IMAGES}
          </span>
        </div>

        <input
          id="property-photo-upload"
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleSelect}
          disabled={remainingImages === 0}
        />

        <label
          htmlFor="property-photo-upload"
          onClick={(event) => {
            if (remainingImages === 0) {
              event.preventDefault();
            }
          }}
          className={`group flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-300 ${
            remainingImages === 0
              ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
              : 'border-blue-200 bg-gradient-to-b from-blue-50/70 to-white hover:border-blue-400 hover:bg-blue-50'
          }`}
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-sm transition-transform duration-300 group-hover:scale-110">
            <UploadCloud size={30} />
          </div>

          <span className="text-sm font-extrabold text-slate-800">
            {remainingImages === 0
              ? isRTL
                ? 'وصلت للحد الأقصى للصور'
                : 'Maximum number of photos reached'
              : t('property.clickToUpload')}
          </span>

          <span className="mt-2 text-xs text-slate-500">
            {isRTL
              ? `يمكنك إضافة ${remainingImages} صور أخرى`
              : `You can add ${remainingImages} more photos`}
          </span>

          <span className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-bold text-blue-600 shadow-sm ring-1 ring-blue-100 transition-colors group-hover:bg-blue-600 group-hover:text-white">
            {isRTL ? 'تصفح الصور' : 'Browse Photos'}
          </span>

          <span className="mt-3 text-[11px] text-slate-400">
            JPG, PNG, WEBP
          </span>
        </label>
      </section>

      {/* Existing Photos */}
      {existingImages.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-slate-800">
                {isRTL ? 'الصور الحالية' : 'Current Photos'}
              </h4>

              <p className="mt-1 text-xs text-slate-500">
                {t('property.uploadedPhotosCount', {
                  count: existingImages.length,
                })}
              </p>
            </div>

            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={19} />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {existingImages.map((image) => {
              const isBusy = busyImageId === image.publicId;
              return (
                <div
                  key={image.publicId}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm"
                >
                  <img
                    src={getImageUrl(image.url) || undefined}
                    alt="Property"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80" />

                  {onDeleteExistingImage && image.publicId && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDeleteExistingImage(image.publicId!)}
                      aria-label={t('property.deleteImage')}
                      title={t('property.deleteImage')}
                      className="absolute top-2 end-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white shadow transition-colors hover:bg-red-600 disabled:opacity-50"
                    >
                      <X size={14} />
                    </button>
                  )}

                  {image.isPrimary ? (
                    <span className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-2 py-1.5 text-[10px] font-bold text-white shadow-lg">
                      <CheckCircle2 size={12} />
                      {t('property.primaryBadge')}
                    </span>
                  ) : (
                    onSetPrimaryExistingImage &&
                    image.publicId && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSetPrimaryExistingImage(image.publicId!)}
                        className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-1 rounded-lg bg-white/90 px-2 py-1.5 text-[10px] font-bold text-slate-800 shadow transition-colors hover:bg-blue-600 hover:text-white disabled:opacity-50"
                      >
                        {t('property.setPrimary')}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* New Photos */}
      {files.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-slate-800">
                {isRTL ? 'الصور الجديدة' : 'New Photos'}
              </h4>

              <p className="mt-1 text-xs text-slate-500">
                {t('property.uploadedPhotosCount', {
                  count: files.length,
                })}
              </p>
            </div>

            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-600">
              {isRTL ? 'جاهزة للرفع' : 'Ready to upload'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm"
              >
                {previews[index] && (
                  <img
                    src={previews[index]}
                    alt={file.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-70" />

                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={isRTL ? 'حذف الصورة' : 'Remove photo'}
                  className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950/70 text-white opacity-100 shadow-lg transition-all hover:bg-red-500 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                >
                  <X size={16} />
                </button>

                <div className="absolute bottom-2 inset-x-2">
                  {index === 0 && existingImages.length === 0 && (
                    <span className="mb-1.5 flex w-fit items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[10px] font-bold text-white shadow-lg">
                      <CheckCircle2 size={11} />
                      {t('property.primaryBadge')}
                    </span>
                  )}

                  <p className="truncate text-[10px] font-medium text-white">
                    {file.name}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Review Summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <ImageIcon size={20} />
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-slate-800">
              {t('property.previewSummary')}
            </h4>

            <p className="mt-1 text-xs text-slate-500">
              {isRTL
                ? 'راجع تفاصيل العقار قبل إتمام النشر.'
                : 'Review your property details before publishing.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
          {summaryItems.map((item, index) => (
            <div
              key={index}
              className={`min-w-0 rounded-xl bg-slate-50 p-3 ${
                item.fullWidth ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="mb-2 flex items-center gap-2 text-slate-400">
                {item.icon}
                <span className="text-[11px] font-semibold">
                  {item.label}
                </span>
              </div>

              <div
                className={`truncate text-sm font-bold ${
                  item.highlight
                    ? 'text-blue-600'
                    : 'text-slate-800'
                }`}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <span className="text-xs font-semibold text-slate-500">
            {isRTL ? 'عدد الصور المضافة' : 'Photos added'}
          </span>

          <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
            <Images size={15} className="text-blue-600" />
            {files.length + existingImages.length}
          </span>
        </div>
      </section>
    </div>
  );
};
