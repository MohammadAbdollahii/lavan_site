# Product import source

`products-source.csv` is the original export. `products-import.json` is the reviewed structural mapping used by the importer. Prices are in toman. Product identifiers use the `csv-` prefix. Images are placeholders, not real product photos. The CSV marks 208 items as limited, but 10 of those have zero stock; therefore they are treated as out of stock. The resulting data has 198 available, 84 out of stock, and 6 contact-only products. No ratings or reviews are invented.

Run `npm run import:products` only after applying the schema with `npx drizzle-kit push`. It inserts missing records, leaves existing records unchanged, and deletes only the eight known demo products, in a single transaction. It does not automatically re-import or overwrite inventory after orders. Back up the database before import; if the spreadsheet changes, the JSON mapping must be updated and validated separately.
