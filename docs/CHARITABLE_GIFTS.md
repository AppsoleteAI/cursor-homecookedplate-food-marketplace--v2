# Charitable gifts

Charitable gifts are portions a PlateMaker sets aside. No card is charged. The gift is not an order, a shop order, or a payout. Web, iOS, and Android use the same source. The website publish on `main` serves these app changes; the Worker `plate-marketplace-api` and installed phone apps wait for their own publish.

The screen is mint, with the green header used by this route. Six section cards stay on this screen: Home plate, FarmGrownBasket, MealPrepGo, FoodTruckPopup, CaterEventDeliver, and SitDownDelicious. A tap shows only that section.

Each section keeps two sample portions until real gifts in that section and metro replace them. Zero through nine real gifts keep both. Ten real gifts leave the first sample. Twenty real gifts leave both. A missing metro, Remote/Other, or an empty 20-mile circle keeps both samples. A sample cannot be taken. Your register does not list samples.

The Charitable chip is the green pill from this screen. It appears on an offering only after the cook logs a gift against that plate or listing and portions remain. The price on that offering stays the sale price.

The offering id is `charitable_gifts.listing_id`, added by `backend/sql/add_charitable_gift_listing_id.sql`. Until that column is on the table, the gift still logs and the chip waits.

## PlateMaker

| | Signed in | Signed out |
| --- | --- | --- |
| Charitable gifts | The cook picks a section, logs a portion, and sees that section in Your register. The cost line is ingredients plus packaging. | The screen sends the cook to sign in. |
| Chip | Your plates, the plate page, Home, Search, Filter, the funnel, the seller stand, the farm market, and the shop item page show the chip on a listing that still has portions set aside. | The public menus can show the chip. The cook cannot log a gift. |

## PlateTaker

| | Signed in | Signed out |
| --- | --- | --- |
| Charitable gifts | The buyer picks a section and takes a real portion. A sample says it cannot be taken. Nothing is charged. | The screen sends the buyer to sign in. |
| Chip | The same menus show the chip. Opening the offering still shows the sale price. Taking the portion stays on Charitable gifts. | The public menus can show the chip. A portion waits for sign-in. |
| Orders | Plate orders and paid shop orders stay the order history. A charitable portion stays on the gift register. | Order history waits for sign-in. |
