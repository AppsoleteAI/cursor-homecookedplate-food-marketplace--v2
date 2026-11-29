import { createTRPCRouter } from "./create-context";
import { signupProcedure } from "./routes/auth/signup/route";
import { checkEligibilityProcedure } from "./routes/auth/check-eligibility/route";
import { checkUsernameProcedure } from "./routes/auth/check-username/route";
import { loginProcedure } from "./routes/auth/login/route";
import { logoutProcedure } from "./routes/auth/logout/route";
import { meProcedure } from "./routes/auth/me/route";
import { updateProfileProcedure } from "./routes/auth/update-profile/route";
import { requestPlatemakerRoleProcedure } from "./routes/auth/request-platemaker-role/route";
import { resetPasswordProcedure } from "./routes/auth/reset-password/route";
import { reactivateAccountProcedure } from "./routes/auth/reactivate-account/route";
import { verifyEmailProcedure } from "./routes/auth/verify-email/route";
import { resendVerificationEmailProcedure } from "./routes/auth/resend-verification-email/route";
import { createMealProcedure } from "./routes/meals/create/route";
import { kitchenPermitProcedure, saveKitchenPermitProcedure } from "./routes/meals/kitchen-permit/route";
import { updateMealDetailsProcedure } from "./routes/meals/update-details/route";
import { listMealsProcedure } from "./routes/meals/list/route";
import { getMealProcedure } from "./routes/meals/get/route";
import { myMealsProcedure } from "./routes/meals/my-meals/route";
import { createOrderProcedure } from "./routes/orders/create/route";
import { listOrdersProcedure } from "./routes/orders/list/route";
import { updateOrderStatusProcedure } from "./routes/orders/update-status/route";
import { abandonUnpaidOrdersProcedure } from "./routes/orders/abandon-unpaid/route";
import { blockCookProcedure } from "./routes/orders/block-cook/route";
import { updatePaymentIntentProcedure } from "./routes/orders/update-payment-intent/route";
import { finalReceiptProcedure } from "./routes/orders/final-receipt/route";
import { createReviewProcedure } from "./routes/reviews/create/route";
import { listReviewsProcedure } from "./routes/reviews/list/route";
import { deleteReviewCommentProcedure } from "./routes/reviews/delete-comment/route";
import { reportReviewCommentProcedure } from "./routes/reviews/report/route";
import { uploadMediaProcedure } from "./routes/media/upload/route";
import { uploadProfileImageProcedure } from "./routes/media/upload-profile/route";
import { reportMealImageProcedure, reportProfileImageProcedure } from "./routes/media/report/route";
import { createPaymentIntentProcedure } from "./routes/payments/create-payment-intent/route";
import { abandonShopOrderProcedure, confirmShopPaymentProcedure, createShopCheckoutProcedure, listShopOrdersProcedure, shopReceiptProcedure, updateShopOrderProcedure } from "./routes/payments/create-shop-checkout/route";
import { confirmCombinedCheckoutProcedure, createCombinedCheckoutProcedure, getAreaStoresProcedure, refundCombinedCheckoutProcedure, setAreaStoreProcedure } from "./routes/payments/combined-checkout/route";
import { confirmWebCheckoutProcedure } from "./routes/payments/confirm-web-checkout/route";
import { deletePromotionProcedure, listMyPromotionsProcedure, listPromotionPlatesProcedure, savePromotionProcedure } from "./routes/promotions/route";
import { deleteAreaOfferProcedure, listMyAreaOffersProcedure, listMyLaneItemsProcedure, offersForListingsProcedure, saveAreaOfferProcedure } from "./routes/area-offers/route";
import { claimGiftProcedure, listMyGiftsProcedure, listOpenGiftsProcedure, openGiftListingsProcedure, saveGiftProcedure } from "./routes/charitable/route";
import { listLaneListingsProcedure, saveLaneListingProcedure } from "./routes/lanes/route";
import { listClipsProcedure, publishClipLinkProcedure, publishClipProcedure, publishStoredClipProcedure, reportClipProcedure } from "./routes/clips/route";
import { confirmPaymentProcedure } from "./routes/payments/confirm-payment/route";
import { createConnectAccountProcedure } from "./routes/payments/create-connect-account/route";
import { getConnectAccountStatusProcedure } from "./routes/payments/get-connect-account-status/route";
import { createSetupIntentProcedure } from "./routes/payments/create-setup-intent/route";
import { getPaymentMethodFromSetupProcedure } from "./routes/payments/get-payment-method-from-setup/route";
import { sendMessageProcedure } from "./routes/messages/send/route";
import { listMessagesProcedure } from "./routes/messages/list/route";
import { listConversationsProcedure } from "./routes/messages/conversations/route";
import { reportMessageProcedure } from "./routes/messages/report/route";
import { subscribeProcedure } from "./routes/membership/subscribe/route";
import { claimEarlyBirdProcedure, earlyBirdOfferProcedure } from "./routes/membership/claim-early-bird/route";
import { locateMembershipProcedure } from "./routes/membership/locate/route";
import { createCheckoutSessionProcedure } from "./routes/payments/create-checkout-session/route";
import { confirmAppleProcedure } from "./routes/membership/confirm-apple/route";
import { confirmGoogleProcedure } from "./routes/membership/confirm-google/route";
import { checkTrialEligibilityProcedure } from "./routes/trials/check-eligibility/route";
import { metroCountsProcedure } from "./routes/admin/metro-counts/route";
import { updateMaxCapProcedure } from "./routes/admin/update-max-cap/route";
import { updateMetroSettingsProcedure } from "./routes/admin/update-metro-settings/route";
import { extendUserTrialProcedure } from "./routes/admin/extend-user-trial/route";
import { getSystemAlertsProcedure } from "./routes/admin/get-system-alerts/route";
import { verifyPreLaunchProcedure } from "./routes/admin/verify-pre-launch/route";
import { toggleGlobalMaintenanceProcedure } from "./routes/admin/toggle-global-maintenance/route";
import { resetAllCountsProcedure } from "./routes/admin/reset-all-counts/route";
import { getAuditLogsProcedure } from "./routes/admin/get-audit-logs/route";
import { getCleanupStatsProcedure } from "./routes/admin/get-cleanup-stats/route";
import { processMediaCleanupProcedure } from "./routes/admin/process-media-cleanup/route";
import { promoteToAdminProcedure } from "./routes/admin/promote-to-admin/route";
import { getMetroAvailabilityProcedure } from "./routes/metro/get-availability/route";
import { hardwareAuditProcedure } from "./routes/auth/hardware-audit/route";
import { deleteAccountProcedure } from "./routes/auth/delete-account/route";
import { setAccountSecurityProcedure } from "./routes/auth/set-account-security/route";
import { finishProviderAccountProcedure } from "./routes/auth/finish-provider-account/route";
import { exportMyDataProcedure } from "./routes/auth/export-data/route";
import { setNotificationPrefsProcedure } from "./routes/auth/set-notification-prefs/route";
import { unpublishMealProcedure } from "./routes/meals/unpublish/route";
import { markAsReadyProcedure } from "./routes/platemaker/mark-as-ready/route";
import { toggleAvailabilityProcedure } from "./routes/platemaker/toggle-availability/route";
import { getAvailabilityProcedure } from "./routes/platemaker/get-availability/route";
import { acceptOrderProcedure } from "./routes/platemaker/accept-order/route";
import { denyOrderProcedure } from "./routes/platemaker/deny-order/route";
import { refundOrderProcedure } from "./routes/platemaker/refund-order/route";
import { getIncomingOrdersProcedure } from "./routes/platemaker/get-incoming-orders/route";
import { getDashboardStatsProcedure } from "./routes/platemaker/get-dashboard-stats/route";
import { getPayoutStandingProcedure } from "./routes/platemaker/get-payout-standing/route";
import { getDeliveryFeeProcedure, setDeliveryFeeProcedure } from "./routes/platemaker/delivery-fee/route";
import { blockPlatetakerProcedure } from "./routes/platemaker/block-platetaker/route";
import { sendPayoutAdminMessageProcedure } from "./routes/platemaker/send-payout-admin-message/route";
import { getPayoutReviewProcedure } from "./routes/admin/get-payout-review/route";
import { recordResponsibilityProcedure } from "./routes/admin/record-responsibility/route";
import { replyPayoutMessageProcedure } from "./routes/admin/reply-payout-message/route";
import { restorePlatemakerSellingProcedure } from "./routes/admin/restore-platemaker-selling/route";
import { listMonitorPlatesProcedure, listScreenNamesProcedure, updateMonitorPlateProcedure, updateScreenNameProcedure } from "./routes/admin/monitor/route";
import { decideModerationProcedure, listModerationQueueProcedure, rescanStoredTextProcedure } from "./routes/admin/moderate/route";
import { listNotificationsProcedure } from "./routes/notifications/list/route";

export const appRouter = createTRPCRouter({
  auth: createTRPCRouter({
    signup: signupProcedure,
    login: loginProcedure,
    logout: logoutProcedure,
    me: meProcedure,
    updateProfile: updateProfileProcedure,
    requestPlatemakerRole: requestPlatemakerRoleProcedure,
    resetPassword: resetPasswordProcedure,
    reactivateAccount: reactivateAccountProcedure,
    checkEligibility: checkEligibilityProcedure,
    checkUsername: checkUsernameProcedure,
    hardwareAudit: hardwareAuditProcedure,
    deleteAccount: deleteAccountProcedure,
    setAccountSecurity: setAccountSecurityProcedure,
    finishProviderAccount: finishProviderAccountProcedure,
    exportMyData: exportMyDataProcedure,
    setNotificationPrefs: setNotificationPrefsProcedure,
    verifyEmail: verifyEmailProcedure,
    resendVerificationEmail: resendVerificationEmailProcedure,
  }),
  meals: createTRPCRouter({
    create: createMealProcedure,
    updateDetails: updateMealDetailsProcedure,
    kitchenPermit: kitchenPermitProcedure,
    saveKitchenPermit: saveKitchenPermitProcedure,
    list: listMealsProcedure,
    get: getMealProcedure,
    myMeals: myMealsProcedure,
    unpublish: unpublishMealProcedure,
  }),
  orders: createTRPCRouter({
    create: createOrderProcedure,
    list: listOrdersProcedure,
    updateStatus: updateOrderStatusProcedure,
    abandonUnpaid: abandonUnpaidOrdersProcedure,
    blockCook: blockCookProcedure,
    updatePaymentIntent: updatePaymentIntentProcedure,
    finalReceipt: finalReceiptProcedure,
  }),
  reviews: createTRPCRouter({
    create: createReviewProcedure,
    list: listReviewsProcedure,
    report: reportReviewCommentProcedure,
    deleteComment: deleteReviewCommentProcedure,
  }),
  media: createTRPCRouter({
    upload: uploadMediaProcedure,
    uploadProfile: uploadProfileImageProcedure,
    reportMealImage: reportMealImageProcedure,
    reportProfileImage: reportProfileImageProcedure,
  }),
  payments: createTRPCRouter({
    createPaymentIntent: createPaymentIntentProcedure,
    createShopCheckout: createShopCheckoutProcedure,
    confirmShopPayment: confirmShopPaymentProcedure,
    createCombinedCheckout: createCombinedCheckoutProcedure,
    confirmCombinedCheckout: confirmCombinedCheckoutProcedure,
    refundCombinedCheckout: refundCombinedCheckoutProcedure,
    setAreaStore: setAreaStoreProcedure,
    getAreaStores: getAreaStoresProcedure,
    confirmWebCheckout: confirmWebCheckoutProcedure,
    listShopOrders: listShopOrdersProcedure,
    updateShopOrder: updateShopOrderProcedure,
    shopReceipt: shopReceiptProcedure,
    abandonShopOrder: abandonShopOrderProcedure,
    confirmPayment: confirmPaymentProcedure,
    createCheckoutSession: createCheckoutSessionProcedure,
    createConnectAccount: createConnectAccountProcedure,
    getConnectAccountStatus: getConnectAccountStatusProcedure,
    createSetupIntent: createSetupIntentProcedure,
    getPaymentMethodFromSetup: getPaymentMethodFromSetupProcedure,
  }),
  messages: createTRPCRouter({
    send: sendMessageProcedure,
    list: listMessagesProcedure,
    conversations: listConversationsProcedure,
    report: reportMessageProcedure,
  }),
  membership: createTRPCRouter({
    subscribe: subscribeProcedure,
    confirmApple: confirmAppleProcedure,
    confirmGoogle: confirmGoogleProcedure,
    earlyBirdOffer: earlyBirdOfferProcedure,
    claimEarlyBird: claimEarlyBirdProcedure,
    locate: locateMembershipProcedure,
  }),
  trials: createTRPCRouter({
    checkEligibility: checkTrialEligibilityProcedure,
  }),
  admin: createTRPCRouter({
    getMetroCounts: metroCountsProcedure,
    updateMaxCap: updateMaxCapProcedure,
    updateMetroSettings: updateMetroSettingsProcedure,
    extendUserTrial: extendUserTrialProcedure,
    getSystemAlerts: getSystemAlertsProcedure,
    verifyPreLaunch: verifyPreLaunchProcedure,
    toggleGlobalMaintenance: toggleGlobalMaintenanceProcedure,
    resetAllCounts: resetAllCountsProcedure,
    getAuditLogs: getAuditLogsProcedure,
    getCleanupStats: getCleanupStatsProcedure,
    processMediaCleanup: processMediaCleanupProcedure,
    promoteToAdmin: promoteToAdminProcedure,
    getPayoutReview: getPayoutReviewProcedure,
    recordResponsibility: recordResponsibilityProcedure,
    replyPayoutMessage: replyPayoutMessageProcedure,
    restorePlatemakerSelling: restorePlatemakerSellingProcedure,
    listMonitorPlates: listMonitorPlatesProcedure,
    updateMonitorPlate: updateMonitorPlateProcedure,
    listScreenNames: listScreenNamesProcedure,
    updateScreenName: updateScreenNameProcedure,
    listModerationQueue: listModerationQueueProcedure,
    decideModeration: decideModerationProcedure,
    rescanStoredText: rescanStoredTextProcedure,
  }),
  metro: createTRPCRouter({
    getAvailability: getMetroAvailabilityProcedure,
  }),
  promotions: createTRPCRouter({
    listMine: listMyPromotionsProcedure,
    listPlates: listPromotionPlatesProcedure,
    save: savePromotionProcedure,
    delete: deletePromotionProcedure,
  }),
  areaOffers: createTRPCRouter({
    listMine: listMyAreaOffersProcedure,
    myItems: listMyLaneItemsProcedure,
    forListings: offersForListingsProcedure,
    save: saveAreaOfferProcedure,
    delete: deleteAreaOfferProcedure,
  }),
  charitable: createTRPCRouter({
    listOpen: listOpenGiftsProcedure,
    listMine: listMyGiftsProcedure,
    openListings: openGiftListingsProcedure,
    save: saveGiftProcedure,
    claim: claimGiftProcedure,
  }),
  lanes: createTRPCRouter({
    list: listLaneListingsProcedure,
    save: saveLaneListingProcedure,
  }),
  clips: createTRPCRouter({
    list: listClipsProcedure,
    publish: publishClipProcedure,
    publishLink: publishClipLinkProcedure,
    publishStored: publishStoredClipProcedure,
    report: reportClipProcedure,
  }),
  notifications: createTRPCRouter({
    list: listNotificationsProcedure,
  }),
  platemaker: createTRPCRouter({
    markAsReady: markAsReadyProcedure,
    getDashboardStats: getDashboardStatsProcedure,
    toggleAvailability: toggleAvailabilityProcedure,
    getAvailability: getAvailabilityProcedure,
    acceptOrder: acceptOrderProcedure,
    denyOrder: denyOrderProcedure,
    refundOrder: refundOrderProcedure,
    getIncomingOrders: getIncomingOrdersProcedure,
    getPayoutStanding: getPayoutStandingProcedure,
    getDeliveryFee: getDeliveryFeeProcedure,
    setDeliveryFee: setDeliveryFeeProcedure,
    blockPlatetaker: blockPlatetakerProcedure,
    sendPayoutAdminMessage: sendPayoutAdminMessageProcedure,
  }),
});

export type AppRouter = typeof appRouter;
