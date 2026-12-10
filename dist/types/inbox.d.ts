export type InboxContract =
  | ActivityNewEvent
  | ActivityNewFrame
  | Activity
  | ConversationPage
  | ConversationPinnedEvent
  | ConversationPinnedFrame
  | ConversationReadEvent
  | ConversationReadFrame
  | ConversationUpdatedEvent
  | ConversationUpdatedFrame
  | Conversation
  | DeliveryFailure
  | Handoff
  | InboxEvent
  | MessageDirection
  | MessageNewFrame
  | MessageSentEvent
  | MessageStatusFrame
  | MessageStatus
  | MessageType
  | Message
  | PairClaim
  | PairOpen
  | PairRequest
  | PushRevokeEvent
  | Referral
  | ResumeResetFrame
  | ResumeSyncedFrame
  | SendMessageResult
  | SessionTokens
  | SocketFrame
  | TimelinePage
  | WindowPatch2
  | ConversationWindow
/**
 * ISO 8601 UTC date-time.
 */
export type Timestamp = string
/**
 * Decimal amount as a string, never a number, so no precision is lost.
 */
export type Money = string
/**
 * E.164 number as digits only, without the leading +.
 */
export type Phone = string
export type MessageDirection = 'inbound' | 'outbound'
/**
 * Wire types. A stored type outside this list is sent as unsupported.
 */
export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'sticker'
  | 'location'
  | 'contacts'
  | 'interactive'
  | 'button'
  | 'reaction'
  | 'template'
  | 'unsupported'
/**
 * DeliveryStatus in wasend-api.
 */
export type MessageStatus =
  'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'clicked' | 'failed' | 'rejected' | 'cancelled' | 'skipped'
/**
 * Null on the last page.
 */
export type NextCursor = string | null
export type HasMore = boolean
/**
 * Body of event in POST /api/v1/inbox/events.
 */
export type InboxEvent =
  | MessageSentEvent
  | ConversationUpdatedEvent
  | ConversationReadEvent
  | ConversationPinnedEvent
  | ActivityNewEvent
  | PushRevokeEvent
/**
 * A message on the wire, discriminated by type. Also produced by wasend-webhook for inbound and echo frames.
 */
export type Message = MessageEnvelope &
  (
    | TextMessage
    | ImageMessage
    | VideoMessage
    | AudioMessage
    | DocumentMessage
    | StickerMessage
    | LocationMessage
    | ContactsMessage
    | InteractiveMessage
    | ButtonMessage
    | ReactionMessage
    | TemplateMessage
    | UnsupportedMessage
  )
export type MessageOrigin = LabelledOrigin | WidgetOrigin
export type InteractiveBody = ButtonReplyBody | ListReplyBody | FlowReplyBody | OutboundInteractiveBody
/**
 * GET /v1/pair/{code}: polled by the device until approved or expired.
 */
export type PairClaim = PairPending | PairExpired | PairApproved
/**
 * GET /v1/pair/{code}/request.
 */
export type PairRequest = PairPending | PairExpired
export type SocketFrame =
  | MessageNewFrame
  | MessageStatusFrame
  | ActivityNewFrame
  | ConversationReadFrame
  | ConversationPinnedFrame
  | ConversationUpdatedFrame
  | ResumeSyncedFrame
  | ResumeResetFrame

/**
 * Inbox event the API posts to the gateway.
 */
export interface ActivityNewEvent {
  kind: 'activity.new'
  conversation_id: string
  phone_number_id: string
  shop_id: number
  activity: Activity
}
export interface Activity {
  id: string
  kind: 'activity'
  type:
    | 'order_created'
    | 'order_paid'
    | 'order_fulfilled'
    | 'order_delivered'
    | 'order_cancelled'
    | 'order_refunded'
    | 'checkout_abandoned'
  /**
   * Null when the Shopify event carried no time.
   */
  occurred_at: Timestamp | null
  /**
   * Null when the order or checkout has no Shopify id.
   */
  reference: string | null
  /**
   * Null when the order or checkout has no Shopify id.
   */
  reference_id: string | null
  /**
   * Null when the Shopify event carried no total.
   */
  amount: Money | null
  /**
   * Null when the Shopify event carried no currency.
   */
  currency: string | null
  /**
   * Null when the line items were not stored.
   */
  item_count: number | null
  /**
   * Null when the activity type has no label.
   */
  status: string | null
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface ActivityNewFrame {
  type: 'activity.new'
  conversation_id: string
  activity: Activity
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
export interface ConversationPage {
  items: Conversation[]
  next_cursor: NextCursor
  has_more: HasMore
}
export interface Conversation {
  id: string
  phone_number_id: string
  customer: ConversationCustomer
  /**
   * Null when the conversation has no message yet.
   */
  last_message: LastMessage | null
  /**
   * Null when the conversation did not start from a referral.
   */
  referral: Referral | null
  unread_count: number
  /**
   * Null when not pinned.
   */
  pinned_at: Timestamp | null
  /**
   * Null when the contact is not blocked.
   */
  blocked_at: Timestamp | null
  window: ConversationWindow
  /**
   * Null when the conversation is hidden from the list.
   */
  last_event_at: Timestamp | null
}
export interface ConversationCustomer {
  /**
   * Null when the contact is not a Shopify customer.
   */
  id: string | null
  /**
   * Null when neither the contact nor the customer has a name.
   */
  name: string | null
  display_name: string
  /**
   * Null for a contact known only by BSUID.
   */
  phone: Phone | null
  /**
   * Null for a contact known only by BSUID.
   */
  display_phone_number: string | null
  /**
   * Null for a contact known only by phone.
   */
  bsuid: string | null
  /**
   * Null when the contact is not a Shopify customer.
   */
  shopify_customer_id: number | null
}
export interface LastMessage {
  id: string
  /**
   * Content cut at 120 characters plus an ellipsis; empty for media without caption.
   */
  preview: string
  direction: MessageDirection
  type: MessageType
  status: MessageStatus
  occurred_at: Timestamp
}
export interface Referral {
  /**
   * Meta omits it for some referrals.
   */
  source_type: string | null
  /**
   * Meta omits it for some referrals.
   */
  source_url: string | null
  /**
   * Meta omits it for some referrals.
   */
  headline: string | null
  /**
   * Meta omits it for some referrals.
   */
  body: string | null
  /**
   * Meta omits it for some referrals and for ads without media.
   */
  thumbnail_url: string | null
  /**
   * Null for referrals stored before the timestamp was recorded.
   */
  referred_at: Timestamp | null
  /**
   * Null unless source_type is ad.
   */
  ad: ReferralAd | null
}
export interface ReferralAd {
  ad_id: string
  /**
   * Null until the ad is synced from Meta.
   */
  name: string | null
  /**
   * Null until the ad is synced from Meta.
   */
  campaign_name: string | null
  /**
   * Null until the ad is synced from Meta.
   */
  adset_name: string | null
  /**
   * Null when the ad has no synced ad account.
   */
  performance_url: string | null
}
export interface ConversationWindow {
  /**
   * Null when the customer service window is closed.
   */
  csw: WindowEntry | null
  /**
   * Null when the free entry point window is closed.
   */
  fep: WindowEntry | null
}
export interface WindowEntry {
  expires_at: Timestamp
}
/**
 * Inbox event the API posts to the gateway.
 */
export interface ConversationPinnedEvent {
  kind: 'conversation.pinned'
  conversation_id: string
  phone_number_id: string
  pinned: boolean
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface ConversationPinnedFrame {
  type: 'conversation.pinned'
  conversation_id: string
  pinned: boolean
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
/**
 * Inbox event the API posts to the gateway.
 */
export interface ConversationReadEvent {
  kind: 'conversation.read'
  conversation_id: string
  phone_number_id: string
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface ConversationReadFrame {
  type: 'conversation.read'
  conversation_id: string
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
/**
 * Inbox event the API posts to the gateway.
 */
export interface ConversationUpdatedEvent {
  kind: 'conversation.updated'
  conversation_id: string
  phone_number_id: string
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface ConversationUpdatedFrame {
  type: 'conversation.updated'
  conversation_id: string
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
/**
 * Why a terminated message failed.
 */
export interface DeliveryFailure {
  /**
   * Null when the Meta error code maps to no WSCode.
   */
  code: string | null
  reason: string
  message: string
  /**
   * Null when Meta's raw text equals message.
   */
  detail: string | null
}
/**
 * POST /v1/sessions/handoff: a pre-approved code the admin opens in the chat app.
 */
export interface Handoff {
  code: string
  url: string
  /**
   * Unix epoch in milliseconds.
   */
  expires_at: number
}
/**
 * Inbox event the API posts to the gateway after an outbound message is sent.
 */
export interface MessageSentEvent {
  kind: 'message.sent'
  shop_id: number
  /**
   * Null when the sent message is not linked to a conversation; the gateway must not fan it out.
   */
  conversation_id: string | null
  phone_number_id: string
  message: Message
}
/**
 * Keys every message has; the variant matching type narrows payload.
 */
export interface MessageEnvelope {
  id: string
  kind: 'message'
  direction: MessageDirection
  type: MessageType
  /**
   * Shape set by the variant matching type.
   */
  payload: {
    [k: string]: unknown | undefined
  }
  /**
   * Null when the message has no plain-text preview.
   */
  content: string | null
  /**
   * Null when there is nothing to say; never {}.
   */
  metadata: MessageMetadata | null
  status: MessageStatus
  /**
   * Null unless Meta or the pipeline reported an error.
   */
  last_error_message: string | null
  /**
   * Null unless the message is terminated with a failure reason.
   */
  failure: DeliveryFailure | null
  /**
   * Null for messages not sent through an idempotent API call.
   */
  idempotency_key: string | null
  /**
   * Null until Meta accepts an outbound message.
   */
  wamid: string | null
  /**
   * Null unless the message replies to another.
   */
  reply_to_wamid: string | null
  /**
   * Null unless the message was sent in a batch.
   */
  batch_id: string | null
  /**
   * Null for inbound messages and for sources the inbox does not label.
   */
  origin: MessageOrigin | null
  sender: MessageSender
  /**
   * Null for an outbound row Meta has not accepted yet.
   */
  occurred_at: Timestamp | null
  created_at: Timestamp
  /**
   * Null unless the message came from a referral.
   */
  referral: Referral | null
}
export interface MessageMetadata {
  media: MediaSize
}
export interface MediaSize {
  width: number
  height: number
}
export interface LabelledOrigin {
  type: 'broadcast' | 'workflow' | 'shopify_flow' | 'inbox' | 'ctwa'
  /**
   * Null for inbox, and when the source record is gone.
   */
  id: string | null
  /**
   * Null for inbox, and when the source record has no name.
   */
  name: string | null
}
export interface WidgetOrigin {
  type: 'widget'
  id: 'chat_button' | 'phone_collector' | 'back_in_stock'
  /**
   * A widget has no name; the id is its label.
   */
  name: null
}
export interface MessageSender {
  /**
   * Null for legacy rows stored before the sender was recorded.
   */
  type: 'customer' | 'merchant' | 'system' | 'ai' | null
  /**
   * Null unless a staff member or AI agent sent it.
   */
  id: string | null
  /**
   * Null for a sender known only by BSUID, and for merchant messages.
   */
  phone: Phone | null
  /**
   * Null for a sender known only by phone.
   */
  bsuid: string | null
}
export interface TextMessage {
  type: 'text'
  payload: TextPayload
}
export interface TextPayload {
  text: TextBody
}
export interface TextBody {
  body: string
  preview_url?: boolean
}
export interface ImageMessage {
  type: 'image'
  payload: ImagePayload
}
export interface ImagePayload {
  image: MediaBody
}
export interface MediaBody {
  /**
   * Meta media id, inbound only.
   */
  id?: string
  mime_type?: string
  sha256?: string
  /**
   * Hosted copy of an inbound file.
   */
  url?: string
  /**
   * Outbound, echo and history media.
   */
  link?: string
  caption?: string
}
export interface VideoMessage {
  type: 'video'
  payload: VideoPayload
}
export interface VideoPayload {
  video: MediaBody
}
export interface AudioMessage {
  type: 'audio'
  payload: AudioPayload
}
export interface AudioPayload {
  audio: AudioBody
}
export interface AudioBody {
  /**
   * Meta media id, inbound only.
   */
  id?: string
  mime_type?: string
  sha256?: string
  /**
   * Hosted copy of an inbound file.
   */
  url?: string
  /**
   * Outbound, echo and history media.
   */
  link?: string
  caption?: string
  voice?: boolean
}
export interface DocumentMessage {
  type: 'document'
  payload: DocumentPayload
}
export interface DocumentPayload {
  document: DocumentBody
}
export interface DocumentBody {
  /**
   * Meta media id, inbound only.
   */
  id?: string
  mime_type?: string
  sha256?: string
  /**
   * Hosted copy of an inbound file.
   */
  url?: string
  /**
   * Outbound, echo and history media.
   */
  link?: string
  caption?: string
  filename?: string
}
export interface StickerMessage {
  type: 'sticker'
  payload: StickerPayload
}
export interface StickerPayload {
  sticker: StickerBody
}
export interface StickerBody {
  /**
   * Meta media id, inbound only.
   */
  id?: string
  mime_type?: string
  sha256?: string
  /**
   * Hosted copy of an inbound file.
   */
  url?: string
  /**
   * Outbound, echo and history media.
   */
  link?: string
  caption?: string
  animated?: boolean
}
export interface LocationMessage {
  type: 'location'
  payload: LocationPayload
}
export interface LocationPayload {
  location: LocationBody
}
export interface LocationBody {
  latitude: number
  longitude: number
  name?: string
  address?: string
  url?: string
}
export interface ContactsMessage {
  type: 'contacts'
  payload: ContactsPayload
}
export interface ContactsPayload {
  /**
   * @minItems 1
   */
  contacts: [ContactCard, ...ContactCard[]]
}
export interface ContactCard {
  name: ContactName
  phones?: ContactPhone[]
  emails?: ContactEmail[]
  org?: ContactOrg
  addresses?: ContactAddress[]
  urls?: ContactUrl[]
  birthday?: string
}
export interface ContactName {
  formatted_name: string
  first_name?: string
  last_name?: string
  middle_name?: string
  suffix?: string
  prefix?: string
}
export interface ContactPhone {
  phone?: string
  type?: string
  wa_id?: string
}
export interface ContactEmail {
  email?: string
  type?: string
}
export interface ContactOrg {
  company?: string
  department?: string
  title?: string
}
export interface ContactAddress {
  street?: string
  city?: string
  state?: string
  zip?: string
  country?: string
  country_code?: string
  type?: string
}
export interface ContactUrl {
  url?: string
  type?: string
}
export interface InteractiveMessage {
  type: 'interactive'
  payload: InteractivePayload
}
export interface InteractivePayload {
  interactive: InteractiveBody
}
export interface ButtonReplyBody {
  type: 'button_reply'
  button_reply: InteractiveReply
}
export interface InteractiveReply {
  id: string
  title: string
  description?: string
}
export interface ListReplyBody {
  type: 'list_reply'
  list_reply: InteractiveReply
}
export interface FlowReplyBody {
  type: 'nfm_reply'
  /**
   * Meta object stored verbatim; WaSend neither builds nor reads it.
   */
  nfm_reply: {}
}
export interface OutboundInteractiveBody {
  type:
    | 'button'
    | 'list'
    | 'cta_url'
    | 'flow'
    | 'product'
    | 'product_list'
    | 'catalog_message'
    | 'location_request_message'
    | 'address_message'
    | 'call_permission_request'
  /**
   * Meta object stored verbatim; WaSend neither builds nor reads it.
   */
  header?: {}
  body?: InteractiveText
  footer?: InteractiveText
  /**
   * Meta object stored verbatim; WaSend neither builds nor reads it.
   */
  action?: {}
}
export interface InteractiveText {
  text: string
}
export interface ButtonMessage {
  type: 'button'
  payload: ButtonPayload
}
export interface ButtonPayload {
  button: ButtonBody
}
export interface ButtonBody {
  text: string
  payload?: string
}
export interface ReactionMessage {
  type: 'reaction'
  payload: ReactionPayload
}
export interface ReactionPayload {
  reaction: ReactionBody
}
export interface ReactionBody {
  message_id: string
  /**
   * Empty when the customer removed the reaction.
   */
  emoji: string
}
export interface TemplateMessage {
  type: 'template'
  payload: TemplatePayload
}
export interface TemplatePayload {
  template: TemplateBody
}
export interface TemplateBody {
  name: string
  language: TemplateLanguage
  /**
   * Template definition, outbound only. Meta object stored verbatim; WaSend neither builds nor reads it.
   */
  components?: unknown[]
  /**
   * Values sent, outbound only. Meta object stored verbatim; WaSend neither builds nor reads it.
   */
  parameters?: unknown[]
  /**
   * Null for a template no one rendered, such as coexistence history.
   */
  rendered: RenderedTemplate | null
}
export interface TemplateLanguage {
  code: string
  policy?: string
}
export interface RenderedTemplate {
  /**
   * Null when the template has no header.
   */
  header: RenderedTextHeader | RenderedMediaHeader | null
  /**
   * Null when the template has no body.
   */
  body: string | null
  /**
   * Null when the template has no footer.
   */
  footer: string | null
  buttons: RenderedButton[]
}
export interface RenderedTextHeader {
  type: 'text'
  text: string
}
export interface RenderedMediaHeader {
  type: 'image' | 'video' | 'document' | 'location'
  media_url?: string
}
export interface RenderedButton {
  type: string
  text: string
}
export interface UnsupportedMessage {
  type: 'unsupported'
  /**
   * An unsupported message never carries a payload.
   */
  payload: null
}
/**
 * Inbox event the API posts to the gateway when a shop loses inbox push.
 */
export interface PushRevokeEvent {
  kind: 'push.revoke'
  shop_id: string
  phone_number_id: string
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface MessageNewFrame {
  type: 'message.new'
  conversation_id: string
  message: Message
  /**
   * Inbound only: the WhatsApp profile name, else the phone or BSUID.
   */
  contact_name?: string
  window?: WindowPatch
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
/**
 * Absent when there is nothing to patch.
 */
export interface WindowPatch {
  /**
   * Null closes the customer service window.
   */
  csw?: WindowEntry | null
  /**
   * Null closes the free entry point window.
   */
  fep?: WindowEntry | null
}
/**
 * Socket frame the inbox gateway sends.
 */
export interface MessageStatusFrame {
  type: 'message.status'
  wamid: string
  status: MessageStatus
  occurred_at: Timestamp
  /**
   * Absent when the status callback carries no conversation.
   */
  conversation_id?: string
  window?: WindowPatch1
  /**
   * Journal position of the frame in its inbox.
   */
  seq: number
}
/**
 * Absent when Meta reported no conversation expiry.
 */
export interface WindowPatch1 {
  /**
   * Null closes the customer service window.
   */
  csw?: WindowEntry | null
  /**
   * Null closes the free entry point window.
   */
  fep?: WindowEntry | null
}
export interface PairPending {
  status: 'pending'
  user_agent: string
  /**
   * Unix epoch in milliseconds.
   */
  created_at: number
  /**
   * Unix epoch in milliseconds.
   */
  expires_at: number
}
export interface PairExpired {
  status: 'expired'
}
export interface PairApproved {
  status: 'approved'
  access_token: string
  refresh_token: string
  /**
   * Access token lifetime in seconds.
   */
  expires_in: number
}
/**
 * POST /v1/pair.
 */
export interface PairOpen {
  code: string
  /**
   * Unix epoch in milliseconds.
   */
  expires_at: number
}
/**
 * Sent once after a resume: synced after replaying, reset when the client must refetch.
 */
export interface ResumeResetFrame {
  type: 'resume.reset'
  /**
   * Head of the journal; 0 when it is empty.
   */
  seq: number
  /**
   * Oldest seq still replayable; 0 when the journal is empty.
   */
  floor: number
}
/**
 * Sent once after a resume: synced after replaying, reset when the client must refetch.
 */
export interface ResumeSyncedFrame {
  type: 'resume.synced'
  /**
   * Head of the journal; 0 when it is empty.
   */
  seq: number
  /**
   * Oldest seq still replayable; 0 when the journal is empty.
   */
  floor: number
}
export interface SendMessageResult {
  message_id: string
  /**
   * Null while the message is still queued.
   */
  wamid: string | null
  status: MessageStatus
}
/**
 * POST /v1/sessions and /v1/sessions/refresh.
 */
export interface SessionTokens {
  access_token: string
  refresh_token: string
  /**
   * Access token lifetime in seconds.
   */
  expires_in: number
}
export interface TimelinePage {
  items: (Message | Activity)[]
  next_cursor: NextCursor
  has_more: HasMore
  /**
   * Cursor of the newest item, to poll for newer items; null on an empty page without a cursor.
   */
  since: string | null
}
/**
 * Non-empty subset of the window. A frame with nothing to patch leaves window out; it never sends {}.
 */
export interface WindowPatch2 {
  /**
   * Null closes the customer service window.
   */
  csw?: WindowEntry | null
  /**
   * Null closes the free entry point window.
   */
  fep?: WindowEntry | null
}
