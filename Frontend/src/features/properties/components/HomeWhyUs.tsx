import React from 'react';
import { useTranslation } from 'react-i18next';
import { Scale, DollarSign, ShieldCheck } from 'lucide-react';
import { Card } from '@/shared/ui/Card';

export const HomeWhyUs: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section className="max-w-6xl mx-auto px-4 space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold text-text-primary">{t('home.whyTitle')}</h2>
        <p className="text-sm text-text-secondary max-w-xl mx-auto">{t('home.whySubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="space-y-3 p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
            <Scale className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-text-primary">{t('home.feature1Title')}</h3>
          <p className="text-xs text-text-secondary leading-relaxed">{t('home.feature1Desc')}</p>
        </Card>

        <Card className="space-y-3 p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-success-soft text-success-text flex items-center justify-center mx-auto">
            <DollarSign className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-text-primary">{t('home.feature2Title')}</h3>
          <p className="text-xs text-text-secondary leading-relaxed">{t('home.feature2Desc')}</p>
        </Card>

        <Card className="space-y-3 p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-accent-light text-accent-dark flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-text-primary">{t('home.feature3Title')}</h3>
          <p className="text-xs text-text-secondary leading-relaxed">{t('home.feature3Desc')}</p>
        </Card>
      </div>
    </section>
  );
};
