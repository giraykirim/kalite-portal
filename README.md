# Kalite Portalı

SharePoint üzerinde, iç ağda kullanılmak üzere hazırlanmış React + Tailwind CSS kalite portalı.

## Komutlar

```powershell
npm install
npm run dev
npm run build
npm run self-check
```

## Admin Girişi

Admin kullanıcı adı ve parolası build sırasında `.env` ile verilir:

```powershell
VITE_ADMIN_USER=admin
VITE_ADMIN_PASSWORD=degistirin
```

Parola tanımlı değilse admin girişi kapalı kalır. Bu yalnızca basit bir UI kapısıdır; gerçek yetki SharePoint liste izinleriyle verilmelidir.

## SharePoint

Uygulama SharePoint sayfasında çalışırken `_spPageContextInfo.webAbsoluteUrl` üzerinden aynı site içindeki listeleri kullanır. Yerel geliştirmede aynı veri modeli `localStorage` ile çalışır.

Gerekli listeler:

- `QualityCategories`: `Title`, `PortalId`, `Description`, `Color`, `Icon`, `SortOrder`
- `QualityDocuments`: `Title`, `PortalId`, `Kind`, `Description`, `Body`, `Url`, `Color`, `Icon`, `CategoryId`, `ParentId`, `SortOrder`
- `QualitySuggestions`: `Title`, `PortalId`, `Requester`, `Message`, `CategoryId`, `CreatedAt`, `Status`
