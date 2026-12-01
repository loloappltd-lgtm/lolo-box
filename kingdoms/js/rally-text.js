// short texts for the barracks rally point (Arabic / English)
import { lang } from './i18n.js';
const T = {
  ar: { rally: '📍 مكان التجمع', rallyHow: 'المس المكان اللي العساكر الجداد يروحوا له أول ما يطلعوا من الثكنة', rallySet: '📍 تمام! العساكر الجداد هيروحوا هناك', rallyBad: 'مينفعش هنا — اختار أرض فاضية', rallyOff: 'شيل مكان التجمع', rallyNone: 'حدد مكان التجمع من الثكنة الأول', rallyGo: 'للتجمع', rallyOn: '📍 العساكر الجداد بيروحوا لمكان التجمع' },
  en: { rally: '📍 Rally point', rallyHow: 'Tap the place new soldiers walk to when they leave the barracks', rallySet: '📍 Done! New soldiers will go there', rallyBad: 'Not here — pick free ground', rallyOff: 'Remove rally point', rallyNone: 'Set a rally point at the barracks first', rallyGo: 'Rally', rallyOn: '📍 New soldiers walk to the rally point' },
};
export const rt = (k) => (T[lang()] || T.ar)[k];
