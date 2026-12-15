
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { useToast } from '@/shared/ui/ToastContext';
import { formatApiError } from '@/shared/api/client';
import { LISTING_TYPES, PROPERTY_TYPES } from '@/shared/api/enumValues';

import {
  useProperty,
  useCreateProperty,
  useUpdateProperty,
  useUploadPropertyImages,
  useSetPrimaryPropertyImage,
  useDeletePropertyImage,
} from '@/features/properties/hooks/useProperties';

import {
  PropertyFormStep1Basic,
  type PropertyFormData,
} from '../components/PropertyFormStep1Basic';

import { PropertyFormStep2Specs } from '../components/PropertyFormStep2Specs';
import { PropertyFormStep3Photos } from '../components/PropertyFormStep3Photos';

const propertySchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().optional().default(''),
  price: z.number().min(1, 'Price must be greater than 0').max(1_000_000_000, 'Price is too high'),
  listingType: z.enum(LISTING_TYPES),
  propertyType: z.enum(PROPERTY_TYPES),
  city: z.string().min(1, 'Please select a city'),
  address: z.string().min(3, 'Address is required'),
  bedrooms: z.number().min(0).max(50),
  bathrooms: z.number().min(0).max(50),
  areaSqm: z.number().min(10, 'Area must be at least 10 m²').max(100_000),

  latitude: z.preprocess(
    (value) =>
      typeof value === 'number' && Number.isNaN(value)
        ? undefined
        : value,
    z.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90').optional()
  ),

  longitude: z.preprocess(
    (value) =>
      typeof value === 'number' && Number.isNaN(value)
        ? undefined
        : value,
    z.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180').optional()
  ),

  features: z.array(z.string()).default([]),
});

export const PropertyFormPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();

  const isEditMode = !!publicId;

  const navigate = useNavigate();
  const { t } = useTranslation();

  const { success: showSuccess, error: showError } = useToast();

  const [currentStep, setCurrentStep] = useState(1);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);

  const {
    data: existingProp,
    isLoading: isFetching,
  } = useProperty(publicId);

  const createMutation = useCreateProperty();
  const updateMutation = useUpdateProperty();
  const uploadMutation = useUploadPropertyImages();
  const setPrimaryImageMutation = useSetPrimaryPropertyImage();
  const deleteImageMutation = useDeletePropertyImage();

  const handleSetPrimaryExistingImage = async (imagePublicId: string) => {
    if (!publicId) return;
    try {
      setBusyImageId(imagePublicId);
      await setPrimaryImageMutation.mutateAsync({ publicId, imageId: imagePublicId });
      showSuccess(t('property.primaryImage'));
    } catch (err: unknown) {
      showError(formatApiError(err, t('common.errorOccurred')));
    } finally {
      setBusyImageId(null);
    }
  };

  const handleDeleteExistingImage = async (imagePublicId: string) => {
    if (!publicId) return;
    try {
      setBusyImageId(imagePublicId);
      await deleteImageMutation.mutateAsync({ publicId, imageId: imagePublicId });
      showSuccess(t('property.deleteImage'));
    } catch (err: unknown) {
      showError(formatApiError(err, t('common.errorOccurred')));
    } finally {
      setBusyImageId(null);
    }
  };

  const form = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),

    defaultValues: {
      title: '',
      description: '',
      price: 1000000,
      listingType: 'Sale',
      propertyType: 'Apartment',
      city: 'Cairo',
      address: '',
      bedrooms: 2,
      bathrooms: 1,
      areaSqm: 120,
      features: [],
    },
  });

  // Load existing property data when editing
  useEffect(() => {
    if (existingProp && isEditMode) {
      form.reset({
        title: existingProp.title || '',
        description: existingProp.description || '',
        price: existingProp.price || 1000000,
        listingType: existingProp.listingType || 'Sale',
        propertyType: existingProp.propertyType || 'Apartment',
        city: existingProp.city || 'Cairo',
        address: existingProp.address || '',
        bedrooms: existingProp.bedrooms ?? 2,
        bathrooms: existingProp.bathrooms ?? 1,
        areaSqm: existingProp.areaSqm ?? 120,
        latitude: existingProp.latitude ?? undefined,
        longitude: existingProp.longitude ?? undefined,
        features: existingProp.features || [],
      });
    }
  }, [existingProp, isEditMode, form]);

  // Submit property
  const onSubmit = async (data: PropertyFormData, event?: React.BaseSyntheticEvent) => {
    event?.preventDefault();

    if (currentStep !== 3) {
      return;
    }

    try {
      let saved;

      if (isEditMode && publicId) {
        // RowVersion is required by the backend when updating
        if (!existingProp?.rowVersion) {
          console.error('RowVersion is missing:', existingProp);

          showError(
            'RowVersion is missing. Could not update the property.'
          );

          return;
        }

        saved = await updateMutation.mutateAsync({
          publicId,
          dto: {
            ...data,
            rowVersion: existingProp.rowVersion,
          },
        });
      } else {
        saved = await createMutation.mutateAsync(data);
      }

      // Upload new images if selected
      if (imageFiles.length > 0 && saved.publicId) {
        try {
          await uploadMutation.mutateAsync({
            publicId: saved.publicId,
            files: imageFiles,
          });
        } catch (uploadErr: unknown) {
          console.error('Image upload error:', uploadErr);

          const apiErr = uploadErr as { detail?: string };

          showError(
            apiErr?.detail || t('common.errorOccurred')
          );

          navigate('/owner/properties');
          return;
        }
      }

      showSuccess(
        t('common.success'),
        isEditMode
          ? t('property.updateSuccess')
          : t('property.createSuccess')
      );

      navigate('/owner/properties');

    } catch (err: unknown) {
      console.error('Property submit error:', err);

      showError(formatApiError(err, t('common.errorOccurred')));
    }
  };

  const steps = [
    { num: 1, label: t('property.stepBasicInfo') },
    { num: 2, label: t('property.stepSpecsLocation') },
    { num: 3, label: t('property.stepPhotosReview') },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

      <div className="flex items-center justify-between">
        <Link
          to="/owner/properties"
          className="text-xs font-semibold text-text-secondary hover:text-primary flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4 rtl-mirror" />
          <span>{t('nav.myProperties')}</span>
        </Link>

        <span className="text-xs font-semibold text-text-muted">
          {t('property.stepOf', {
            current: currentStep,
            total: 3,
          })}
        </span>
      </div>

      <h1 className="text-2xl font-extrabold text-text-primary">
        {isEditMode
          ? t('property.editProperty')
          : t('nav.addProperty')}
      </h1>

      {/* Stepper Header */}
      <div className="flex items-center justify-between gap-2 border-b border-line pb-4">
        {steps.map((s) => (
          <div key={s.num} className="flex items-center gap-2">

            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep === s.num
                  ? 'bg-primary text-white'
                  : currentStep > s.num
                    ? 'bg-success text-white'
                    : 'bg-slate-100 text-text-muted'
              }`}
            >
              {currentStep > s.num
                ? <Check className="w-3.5 h-3.5" />
                : s.num}
            </div>

            <span
              className={`text-xs font-medium hidden sm:inline ${
                currentStep === s.num
                  ? 'text-text-primary font-bold'
                  : 'text-text-muted'
              }`}
            >
              {s.label}
            </span>

          </div>
        ))}
      </div>

      {/* Form Steps */}
      <Card className="p-6 border border-line bg-surface">

        {isEditMode && isFetching ? (
          <div className="py-12 text-center text-sm text-text-secondary">
            {t('common.loading')}
          </div>
        ) : (

         <form
  onSubmit={(e) => {
    e.preventDefault();

    if (currentStep !== 3) {
      return;
    }

    form.handleSubmit(
      (data) => onSubmit(data, e),
      (errors) => {
        console.error('VALIDATION ERRORS:', errors);
      }
    )(e);
  }}
  className="space-y-6"
>

            {currentStep === 1 && (
              <PropertyFormStep1Basic form={form} />
            )}

            {currentStep === 2 && (
              <PropertyFormStep2Specs form={form} />
            )}

            {currentStep === 3 && (
              <PropertyFormStep3Photos
                form={form}
                files={imageFiles}
                onFilesChange={setImageFiles}
                existingImages={existingProp?.images ?? []}
                onSetPrimaryExistingImage={isEditMode && publicId ? handleSetPrimaryExistingImage : undefined}
                onDeleteExistingImage={isEditMode && publicId ? handleDeleteExistingImage : undefined}
                busyImageId={busyImageId}
              />
            )}

            {/* Stepper Navigation */}
            <div className="flex justify-between items-center pt-4 border-t border-line">

              {currentStep > 1 ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCurrentStep((s) => s - 1)}
                >
                  {t('common.back')}
                </Button>
              ) : (
                <div />
              )}

              {currentStep < 3 ? (

                <Button
  key="continue"
  type="button"
  variant="primary"
  disabled={createMutation.isPending || updateMutation.isPending}
  onClick={async () => {
    const fieldsByStep: Record<
      number,
      (keyof PropertyFormData)[]
    > = {
      1: ['title', 'price', 'listingType', 'propertyType'],
      2: [
        'city',
        'address',
        'bedrooms',
        'bathrooms',
        'areaSqm',
      ],
    };

    const fields = fieldsByStep[currentStep];

    if (!fields) return;

    const valid = await form.trigger(fields);

    if (valid) {
      setCurrentStep((s) => s + 1);
    }
  }}
  rightIcon={<ArrowRight className="w-4 h-4 rtl-mirror" />}
>
  {t('common.continue')}
</Button>
              ) : (

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={
                    createMutation.isPending ||
                    updateMutation.isPending ||
                    uploadMutation.isPending
                  }
                >
                  {isEditMode
                    ? t('common.save')
                    : t('property.publishListing')}
                </Button>

              )}

            </div>

          </form>
        )}
      </Card>
    </div>
  );
};
