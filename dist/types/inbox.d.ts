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
  | TimelineItem
  | TimelinePage
  | WindowPatch2
  | ConversationWindow
/**
 * Inbox event the API posts to the gateway.
 */
export type ActivityNewEvent = EventEnvelope & {
  type: 'activity.new'
  conversation_id: Id
  activity: Activity
}
/**
 * Id issued by Shopify or Meta: a decimal integer carried as a digit string, so it never loses precision in JSON numbers.
 */
export type NumericId = string
/**
 * RFC 3339 date-time in UTC, always ending in Z. Never unix seconds or a local offset; producers convert at their boundary (Meta unix strings in the webhook, Carbon in the API).
 */
export type Timestamp = string
/**
 * Every id on the wire is a string, never a number. Internal ids keep the format the producer stores (UUID, prefixed, wamid); the shape is opaque to consumers.
 */
export type Id = string
/**
 * Every id on the wire is a string, never a number. Internal ids keep the format the producer stores (UUID, prefixed, wamid); the shape is opaque to consumers.
 */
export type Id1 = string
/**
 * Socket frame the inbox gateway sends.
 */
export type ActivityNewFrame = FrameEnvelope & {
  type: 'activity.new'
  seq: number
  conversation_id: Id
  activity: Activity
}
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
 * DeliveryStatus in wasend-api, without clicked: a click is a timestamp on the message (clicked_at), not a status.
 */
export type MessageStatus =
  'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'rejected' | 'cancelled' | 'skipped'
/**
 * Null on the last page.
 */
export type NextCursor = string | null
export type HasMore = boolean
/**
 * Inbox event the API posts to the gateway.
 */
export type ConversationPinnedEvent = EventEnvelope & {
  type: 'conversation.pinned'
  conversation_id: Id
  pinned: boolean
}
/**
 * Socket frame the inbox gateway sends.
 */
export type ConversationPinnedFrame = FrameEnvelope & {
  type: 'conversation.pinned'
  seq: number
  conversation_id: Id
  pinned: boolean
}
/**
 * Inbox event the API posts to the gateway.
 */
export type ConversationReadEvent = EventEnvelope & {
  type: 'conversation.read'
  conversation_id: Id
}
/**
 * Socket frame the inbox gateway sends.
 */
export type ConversationReadFrame = FrameEnvelope & {
  type: 'conversation.read'
  seq: number
  conversation_id: Id
}
/**
 * Inbox event the API posts to the gateway.
 */
export type ConversationUpdatedEvent = EventEnvelope & {
  type: 'conversation.updated'
  conversation_id: Id
}
/**
 * Socket frame the inbox gateway sends.
 */
export type ConversationUpdatedFrame = FrameEnvelope & {
  type: 'conversation.updated'
  seq: number
  conversation_id: Id
}
/**
 * Body of event in POST /api/v1/inbox/events, discriminated by type.
 */
export type InboxEvent =
  | MessageSentEvent
  | ConversationUpdatedEvent
  | ConversationReadEvent
  | ConversationPinnedEvent
  | ActivityNewEvent
  | PushRevokeEvent
/**
 * Inbox event the API posts to the gateway after an outbound message is sent. The API only emits it for a message that belongs to a conversation.
 */
export type MessageSentEvent = EventEnvelope & {
  type: 'message.sent'
  conversation_id: Id
  message: Message
}
/**
 * A message on the wire, discriminated by type. Each variant composes the shared envelope and owns its payload. A stored type outside the list is sent as unsupported with payload null. Also produced by wasend-webhook for inbound and echo frames.
 */
export type Message =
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
export type TextMessage = MessageEnvelope & {
  type: 'text'
  payload: TextPayload
}
export type MessageOrigin = LabelledOrigin | WidgetOrigin
export type ImageMessage = MessageEnvelope & {
  type: 'image'
  payload: ImagePayload
}
export type VideoMessage = MessageEnvelope & {
  type: 'video'
  payload: VideoPayload
}
export type AudioMessage = MessageEnvelope & {
  type: 'audio'
  payload: AudioPayload
}
export type DocumentMessage = MessageEnvelope & {
  type: 'document'
  payload: DocumentPayload
}
export type StickerMessage = MessageEnvelope & {
  type: 'sticker'
  payload: StickerPayload
}
export type LocationMessage = MessageEnvelope & {
  type: 'location'
  payload: LocationPayload
}
export type ContactsMessage = MessageEnvelope & {
  type: 'contacts'
  payload: ContactsPayload
}
export type InteractiveMessage = MessageEnvelope & {
  type: 'interactive'
  payload: InteractivePayload
}
export type InteractiveBody = ButtonReplyBody | ListReplyBody | FlowReplyBody | OutboundInteractiveBody
export type ButtonMessage = MessageEnvelope & {
  type: 'button'
  payload: ButtonPayload
}
export type ReactionMessage = MessageEnvelope & {
  type: 'reaction'
  payload: ReactionPayload
}
export type TemplateMessage = MessageEnvelope & {
  type: 'template'
  payload: TemplatePayload
}
export type UnsupportedMessage = MessageEnvelope & {
  type: 'unsupported'
  /**
   * An unsupported message never carries a payload.
   */
  payload: null
}
/**
 * Inbox event the API posts to the gateway when a shop loses inbox push.
 */
export type PushRevokeEvent = EventEnvelope & {
  type: 'push.revoke'
}
/**
 * Socket frame the inbox gateway sends.
 */
export type MessageNewFrame = FrameEnvelope & {
  type: 'message.new'
  seq: number
  conversation_id: Id
  message: Message
  /**
   * Null for outbound messages. For inbound, the WhatsApp profile name, else the phone or BSUID.
   */
  contact_name: string | null
  window?: WindowPatch
}
/**
 * Socket frame the inbox gateway sends. The gateway resolves the conversation from the wamid and sends nothing when it cannot.
 */
export type MessageStatusFrame = FrameEnvelope & {
  type: 'message.status'
  seq: number
  conversation_id: Id
  wamid: Id
  status: MessageStatus
  window?: WindowPatch1
}
/**
 * GET /v1/pair/{code}: polled by the device until approved or expired.
 */
export type PairClaim = PairPending | PairExpired | PairApproved
/**
 * GET /v1/pair/{code}/request.
 */
export type PairRequest = PairPending | PairExpired
/**
 * Sent once after a resume the journal can no longer replay: the client must refetch.
 */
export type ResumeResetFrame = FrameEnvelope & {
  type: 'resume.reset'
  /**
   * Oldest seq still replayable; 0 when the journal is empty.
   */
  floor: number
}
/**
 * Sent once after a resume replayed the journal: the client is up to date.
 */
export type ResumeSyncedFrame = FrameEnvelope & {
  type: 'resume.synced'
  /**
   * Oldest seq still replayable; 0 when the journal is empty.
   */
  floor: number
}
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
 * One entry of a conversation timeline. kind (message or activity) names the entity; it is not an event discriminator.
 */
export type TimelineItem = Message | Activity

/**
 * API to gateway: which shop and phone number the event belongs to, and when it happened.
 */
export interface EventEnvelope {
  type: string
  shop_id: NumericId
  phone_number_id: NumericId
  occurred_at: Timestamp
}
/**
 * A Shopify order or checkout event shown in the timeline. The client derives labels and the '#'-prefixed reference from type and reference_id.
 */
export interface Activity {
  id: Id1
  kind: 'activity'
  /**
   * Enum growth: a producer maps an activity type the consumers do not know to other, and ships a new type consumer-first.
   */
  type:
    | 'order_created'
    | 'order_paid'
    | 'order_fulfilled'
    | 'order_delivered'
    | 'order_cancelled'
    | 'order_refunded'
    | 'checkout_abandoned'
    | 'other'
  /**
   * Null when the Shopify event carried no time.
   */
  occurred_at: Timestamp | null
  /**
   * Shopify order or checkout id. Null when the order or checkout has no Shopify id.
   */
  reference_id: NumericId | null
  /**
   * Null when the Shopify event carried no total or no currency.
   */
  total: Money | null
  /**
   * Null when the line items were not stored.
   */
  item_count: number | null
  /**
   * Raw AbandonedCheckoutStatus of a checkout_abandoned activity. Null for every other type, which carries no status beyond type.
   */
  status: 'PENDING' | 'ABANDONED' | 'COMPLETED' | 'RECOVERED' | 'EXPIRED' | null
}
/**
 * Amount and currency as one unit, like Shopify MoneyV2. The amount is a decimal string, never a number, so no precision is lost.
 */
export interface Money {
  amount: string
  /**
   * ISO 4217 code.
   */
  currency: string
}
/**
 * Gateway to client: the journal position and when the frame was produced.
 */
export interface FrameEnvelope {
  type: string
  /**
   * Journal position of the frame in its inbox. 0 means an empty journal and only a resume frame sends it; every other frame narrows this to >= 1.
   */
  seq: number
  occurred_at: Timestamp
}
/**
 * Strict whole-page contract for producers and tests. Consumers read it with parseConversationPageItems, which validates each item on its own.
 */
export interface ConversationPage {
  items: Conversation[]
  next_cursor: NextCursor
  has_more: HasMore
}
export interface Conversation {
  id: Id
  phone_number_id: NumericId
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
  id: Id | null
  /**
   * Null when neither the contact nor the customer has a name.
   */
  name: string | null
  /**
   * Null for a contact known only by BSUID.
   */
  phone: Phone | null
  /**
   * Null for a contact known only by phone.
   */
  bsuid: Id | null
  /**
   * Null when the contact is not a Shopify customer.
   */
  shopify_customer_id: NumericId | null
}
export interface LastMessage {
  id: Id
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
  ad_id: NumericId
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
   * Meta ad account the client builds the performance link from. Null when the ad has no synced ad account.
   */
  ad_account_id: NumericId | null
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
  expires_at: Timestamp
}
/**
 * Keys every message has. payload is not here: each variant owns it, so the variant matching type fixes its shape (an unsupported message has payload null). The client derives the text preview from payload and the error text from failure.
 */
export interface MessageEnvelope {
  id: Id
  kind: 'message'
  direction: MessageDirection
  type: MessageType
  /**
   * Null when there is nothing to say; never {}.
   */
  metadata: MessageMetadata | null
  status: MessageStatus
  /**
   * Null until the customer clicked a link or button of the message.
   */
  clicked_at: Timestamp | null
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
  wamid: Id | null
  /**
   * Null unless the message replies to another.
   */
  reply_to_wamid: Id | null
  /**
   * Null unless the message was sent in a batch.
   */
  batch_id: Id | null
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
  id: Id | null
  /**
   * Null for inbox, and when the source record has no name.
   */
  name: string | null
}
export interface WidgetOrigin {
  type: 'widget'
  widget: 'chat_button' | 'phone_collector' | 'back_in_stock'
}
export interface MessageSender {
  /**
   * Null for legacy rows stored before the sender was recorded.
   */
  type: 'customer' | 'merchant' | 'system' | 'ai' | null
  /**
   * Null unless a staff member or AI agent sent it.
   */
  id: Id | null
  /**
   * Null for a sender known only by BSUID, and for merchant messages.
   */
  phone: Phone | null
  /**
   * Null for a sender known only by phone.
   */
  bsuid: Id | null
}
export interface TextPayload {
  text: TextBody
}
/**
 * Mirrors Meta's text object; preview_url is an optional send flag.
 */
export interface TextBody {
  body: string
  preview_url?: boolean
}
export interface ImagePayload {
  image: MediaBody
}
export interface MediaBody {
  /**
   * Meta media id. Null for outbound, echo and history media, which Meta never issued an id for.
   */
  id: Id | null
  /**
   * Null when the sender did not state one, as for outbound media.
   */
  mime_type: string | null
  /**
   * Null when Meta sent no hash, as for outbound media.
   */
  sha256: string | null
  /**
   * Where to fetch the file: the hosted copy for inbound media, the sent link for outbound. Null when no copy is available.
   */
  url: string | null
  /**
   * Null when the media has no caption.
   */
  caption: string | null
}
export interface VideoPayload {
  video: MediaBody
}
export interface AudioPayload {
  audio: AudioBody
}
export interface AudioBody {
  /**
   * Meta media id. Null for outbound, echo and history media, which Meta never issued an id for.
   */
  id: Id | null
  /**
   * Null when the sender did not state one, as for outbound media.
   */
  mime_type: string | null
  /**
   * Null when Meta sent no hash, as for outbound media.
   */
  sha256: string | null
  /**
   * Where to fetch the file: the hosted copy for inbound media, the sent link for outbound. Null when no copy is available.
   */
  url: string | null
  /**
   * Null when the media has no caption.
   */
  caption: string | null
  /**
   * True for a recorded voice note. Null when the sender did not say, as for outbound audio.
   */
  voice: boolean | null
}
export interface DocumentPayload {
  document: DocumentBody
}
export interface DocumentBody {
  /**
   * Meta media id. Null for outbound, echo and history media, which Meta never issued an id for.
   */
  id: Id | null
  /**
   * Null when the sender did not state one, as for outbound media.
   */
  mime_type: string | null
  /**
   * Null when Meta sent no hash, as for outbound media.
   */
  sha256: string | null
  /**
   * Where to fetch the file: the hosted copy for inbound media, the sent link for outbound. Null when no copy is available.
   */
  url: string | null
  /**
   * Null when the media has no caption.
   */
  caption: string | null
  /**
   * Null when the sender gave no file name.
   */
  filename: string | null
}
export interface StickerPayload {
  sticker: StickerBody
}
export interface StickerBody {
  /**
   * Meta media id. Null for outbound, echo and history media, which Meta never issued an id for.
   */
  id: Id | null
  /**
   * Null when the sender did not state one, as for outbound media.
   */
  mime_type: string | null
  /**
   * Null when Meta sent no hash, as for outbound media.
   */
  sha256: string | null
  /**
   * Where to fetch the file: the hosted copy for inbound media, the sent link for outbound. Null when no copy is available.
   */
  url: string | null
  /**
   * Null when the media has no caption.
   */
  caption: string | null
  /**
   * Null when the sender did not say, as for outbound stickers.
   */
  animated: boolean | null
}
export interface LocationPayload {
  location: LocationBody
}
/**
 * Mirrors Meta's location object; name, address and url are optional because Meta omits them.
 */
export interface LocationBody {
  latitude: number
  longitude: number
  name?: string
  address?: string
  url?: string
}
export interface ContactsPayload {
  /**
   * @minItems 1
   */
  contacts: [ContactCard, ...ContactCard[]]
}
/**
 * Mirrors Meta's contact object; everything except name is optional because Meta sends only the parts the card holds.
 */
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
  wa_id?: Id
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
export interface InteractivePayload {
  interactive: InteractiveBody
}
export interface ButtonReplyBody {
  type: 'button_reply'
  button_reply: InteractiveReply
}
/**
 * Mirrors Meta's reply object; description is optional because Meta omits it for button replies.
 */
export interface InteractiveReply {
  id: Id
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
/**
 * Interactive message WaSend sends, kept in Meta's request shape. header, body, footer and action are optional because each interactive type uses a different subset. The inbox reads none of them: the timeline shows a sent interactive message by its body text only.
 */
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
   * Meta object WaSend builds for the send and stores verbatim; the inbox does not read it.
   */
  header?: {}
  body?: InteractiveText
  footer?: InteractiveText
  /**
   * Meta object (buttons, sections, catalog) WaSend builds for the send and stores verbatim; the inbox does not read it, so it has no typed subset.
   */
  action?: {}
}
export interface InteractiveText {
  text: string
}
export interface ButtonPayload {
  button: ButtonBody
}
/**
 * Mirrors Meta's quick-reply button object; payload is optional because Meta omits it when the button has none.
 */
export interface ButtonBody {
  text: string
  payload?: string
}
export interface ReactionPayload {
  reaction: ReactionBody
}
export interface ReactionBody {
  message_id: Id
  /**
   * Empty when the customer removed the reaction.
   */
  emoji: string
}
export interface TemplatePayload {
  template: TemplateBody
}
/**
 * Mirrors Meta's template object; language.policy, components and parameters are optional because they exist only on what WaSend sent.
 */
export interface TemplateBody {
  name: string
  language: TemplateLanguage
  /**
   * Template definition, outbound only. Optional because inbound and history templates have none. Meta object WaSend builds for the send and stores verbatim; the inbox does not read it.
   */
  components?: unknown[]
  /**
   * Values sent, outbound only. Optional because inbound and history templates have none. Meta object WaSend builds for the send and stores verbatim; the inbox does not read it.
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
  /**
   * Null for a location header, and when the header media was not stored.
   */
  media_url: string | null
}
export interface RenderedButton {
  type: string
  text: string
}
/**
 * Optional because it is a patch: absent when there is nothing to patch, never {}.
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
 * Optional because it is a patch: absent when Meta reported no conversation expiry, never {}.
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
  created_at: Timestamp
  expires_at: Timestamp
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
  expires_at: Timestamp
}
export interface SendMessageResult {
  message_id: Id
  /**
   * Null while the message is still queued.
   */
  wamid: Id | null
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
/**
 * Strict whole-page contract for producers and tests. Consumers read it with parseTimelinePageItems, which validates each item on its own.
 */
export interface TimelinePage {
  items: TimelineItem[]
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
