# Categories

Source: [`packages/catalog/categories.json`](../../packages/catalog/categories.json). Every API entry's `category` must be one of these ids. The schema for this file is in [Catalog schema](./catalog-schema.md#category-categoryschema).

51 categories. None currently sets the optional `description` field.

| id | label |
| --- | --- |
| `animals` | Animals |
| `anime` | Anime |
| `anti-malware` | Anti-Malware |
| `art-design` | Art & Design |
| `authentication` | Authentication |
| `blockchain` | Blockchain |
| `books` | Books |
| `business` | Business |
| `calendar` | Calendar |
| `cloud` | Cloud |
| `continuous-integration` | Continuous Integration |
| `cryptocurrency` | Cryptocurrency |
| `currency-exchange` | Currency Exchange |
| `data-validation` | Data Validation |
| `development` | Development |
| `dictionary` | Dictionary |
| `documentation` | Documentation & Productivity |
| `email` | Email |
| `entertainment` | Entertainment |
| `environment` | Environment |
| `events` | Events |
| `finance` | Finance |
| `food-drink` | Food & Drink |
| `games-comics` | Games & Comics |
| `geocoding` | Geocoding |
| `government` | Government |
| `health` | Health |
| `jobs` | Jobs |
| `machine-learning` | Machine Learning |
| `music` | Music |
| `news` | News |
| `open-data` | Open Data |
| `open-source` | Open Source |
| `patent` | Patent |
| `personality` | Personality |
| `phone` | Phone |
| `photography` | Photography |
| `programming` | Programming |
| `science-math` | Science & Math |
| `security` | Security |
| `shopping` | Shopping |
| `social` | Social |
| `sports-fitness` | Sports & Fitness |
| `test-data` | Test Data |
| `text-analysis` | Text Analysis |
| `tracking` | Tracking |
| `transportation` | Transportation |
| `url-shortener` | URL Shortener |
| `vehicle` | Vehicle |
| `video` | Video |
| `weather` | Weather |

Contributors may append a category in a catalog PR. Removing or renaming one is maintainer-only, because existing entries may reference it. See [Add an API](../how-to/add-an-api.md#adding-a-category).
