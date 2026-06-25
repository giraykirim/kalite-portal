# Kalite Portalı

React, Tailwind CSS ve Lucide ile hazırlanmış tek sayfalık kalite portalı. SharePoint üzerinde iç ağ kullanımı için tasarlanmıştır.

## Komutlar

```powershell
npm install
npm run dev
npm run build
npm run self-check
```

Admin kullanıcı adı ve parolası build sırasında `.env` ile verilir:

```powershell
VITE_ADMIN_USER=admin
VITE_ADMIN_PASSWORD=degistirin
```

Parola tanımlı değilse admin girişi kapalı kalır. Bu yalnızca basit bir UI kapısıdır; gerçek yetki SharePoint liste izinleriyle verilmelidir.

## SharePoint Lists

Uygulama SharePoint sayfasında çalışırken `_spPageContextInfo.webAbsoluteUrl` üzerinden aynı site içindeki listeleri kullanır. Yerel geliştirmede aynı veri modeli `localStorage` ile çalışır.

Gerekli listeler:

- `QualityCategories`: `Title`, `PortalId`, `Description`, `Color`, `Icon`, `SortOrder`
- `QualityDocuments`: `Title`, `PortalId`, `Kind`, `Description`, `Body`, `Url`, `Color`, `Icon`, `CategoryId`, `ParentId`, `SortOrder`
- `QualitySuggestions`: `Title`, `PortalId`, `Requester`, `Message`, `CategoryId`, `CreatedAt`, `Status`

İlk sürüm küçük veri hacmi için listeyi tam senkronize eder. Kayıt sayısı büyürse `src/app/store.ts` içindeki SharePoint adapter item-level update yapacak şekilde ayrılabilir.
