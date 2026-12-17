/** Central GROQ query definitions and reusable projections. */

import {defineQuery} from 'groq'
import type {QueryParams} from '@sanity/client'
import {createMultilingualField, type Language} from '../utils/language.js'
// Staging can see staging + published content; production sees published content only.

const isStaging = import.meta.env.PUBLIC_SITE_ENV === 'staging'

/**
 * Filter for listing pages - excludes drafts, includes staging on testing site.
 * Use for: programPage, artistPage, articlePage, sponsorPage, publishedArticles, publishedArtists
 */
const LISTING_FILTER = isStaging
  ? `(publishingStatus in ["staging", "published", "scheduled"] || !defined(publishingStatus))`
  : `(publishingStatus in ["published", "scheduled"] || !defined(publishingStatus))`

/**
 * Filter for strict "published only" content - includes staging on testing site.
 * Use for: publishedEvents, eventsByDate, selectedEvents, selectedArtists
 */
const PUBLISHED_FILTER = isStaging
  ? `(publishingStatus in ["staging", "published"] || !defined(publishingStatus))`
  : `(publishingStatus == "published" || !defined(publishingStatus))`

/**
 * Filter for dereferenced arrays (artist[]-> or selectedEvents[]->).
 * Checks publishingStatus on the referenced document.
 */
const REF_PUBLISHED_FILTER = isStaging
  ? `(@->publishingStatus in ["staging", "published"] || !defined(@->publishingStatus))`
  : `(@->publishingStatus == "published" || !defined(@->publishingStatus))`

const EVENT_ORDER_ASC = `eventDateValue asc, eventStartTimeValue asc, coalesce(title_no, title_en, title) asc`
const EVENT_ORDER_TIME_ASC = `eventStartTimeValue asc, coalesce(title_no, title_en, title) asc`

/**
 * Type-safe query definition with typed params.
 * Result types are applied at the data-service boundary where fetches execute.
 */
export interface QueryDefinition<TParams extends QueryParams = QueryParams> {
  query: ReturnType<typeof defineQuery>
  params: TParams
}

// Keep component projections explicit to avoid over-fetching and weak typing.

// Leaf components (no nesting) - standalone content blocks
const IMAGE_COMPONENT = `
  _type == "imageComponent" => {
    _type,
    _key,
    "image": image{
      asset->{
        _id,
        url,
        metadata {
          dimensions {
            width,
            height,
            aspectRatio
          },
          lqip,
          palette {
            dominant {
              background,
              foreground
            }
          }
        }
      },
      hotspot,
      crop
    },
    "alt": alt,
    "caption": caption,
    "credit": credit,
    credit_no,
    credit_en,
    aspectRatio,
    cardFormat,
    size
  }`

const VIDEO_COMPONENT = `
  _type == "videoComponent" => {
    _type,
    _key,
    videoType,
    "video": video{
      asset->{
        _id,
        url,
        mimeType
      }
    },
    youtubeUrl,
    vimeoUrl,
    externalUrl,
    aspectRatio,
    cardFormat,
    title,
    description,
    autoplay,
    muted,
    controls,
    loop
  }`

const QUOTE_COMPONENT = `
  _type == "quoteComponent" => {
    ...
  }`

const SPOTIFY_COMPONENT = `
  _type == "spotifyComponent" => {
    ...
  }`

const LINK_COMPONENT = `
  _type == "linkComponent" => {
    _type,
    _key,
    links[]{
      linkType,
      text,
      url,
      description,
      openInNewTab,
      "internalLink": select(
        linkType == "internal" && defined(internalLink) => internalLink->{
          _type,
          "slug": coalesce(slug_no.current, slug_en.current, slug.current),
          "slug_no": slug_no.current,
          "slug_en": slug_en.current
        }
      )
    }
  }`

const HEADING_COMPONENT = `
  _type == "headingComponent" => {
    ...
  }`

const BUTTON_COMPONENT = `
  _type == "buttonComponent" => {
    ...
  }`

const COUNTDOWN_COMPONENT = `
  _type == "countdownComponent" => {
    ...
  }`

function buildImageCreditField(language: Language = 'no'): string {
  return language === 'en'
    ? '"credit": coalesce(imageCredit_en, imageCredit_no)'
    : '"credit": coalesce(imageCredit_no, imageCredit_en)'
}

function buildEventImageSelection(language: Language = 'no'): string {
  return `
  "image": {
    "image": image{
      asset->{
        _id,
        url,
        metadata {
          dimensions {
            width,
            height,
            aspectRatio
          },
          lqip,
          palette {
            dominant {
              background,
              foreground
            }
          }
        }
      },
      hotspot,
      crop
    },
    "alt": coalesce(imageAlt_no, imageAlt_en, image.alt),
    ${buildImageCreditField(language)}
  }
`
}

function buildArtistImageSelection(language: Language = 'no'): string {
  return `
  "image": {
    "image": image{
      asset->{
        _id,
        url,
        metadata {
          dimensions {
            width,
            height,
            aspectRatio
          },
          lqip,
          palette {
            dominant {
              background,
              foreground
            }
          }
        }
      },
      hotspot,
      crop
    },
    "alt": ${language === 'en'
      ? 'coalesce(imageAlt_en, imageAlt_no, image.alt)'
      : 'coalesce(imageAlt_no, imageAlt_en, image.alt)'},
    ${buildImageCreditField(language)}
  }
`
}

function buildArticleImageSelection(language: Language = 'no'): string {
  return `
  "image": {
    "image": image{
      asset->{
        _id,
        url,
        metadata {
          dimensions {
            width,
            height,
            aspectRatio
          },
          lqip,
          palette {
            dominant {
              background,
              foreground
            }
          }
        }
      },
      hotspot,
      crop
    },
    "alt": coalesce(imageAlt_no, imageAlt_en, image.alt),
    ${buildImageCreditField(language)}
  }
`
}

function buildEventDateSelection(language: Language = 'no'): string {
  const titleField = language === 'en'
    ? '"title": coalesce(title_display_en, title_display_no, title_display)'
    : '"title": coalesce(title_display_no, title_display_en, title_display)'

  return `
  eventDate->{
    _id,
    date,
    title_display_no,
    title_display_en,
    ${titleField}
  }
`
}

function buildVenueSelection(): string {
  return `
  _id,
  title,
  name,
  address,
  city,
  "slug": slug.current
`
}

function buildShowingVenueProjection(): string {
  return `"venue": select(
    defined(venueMode) && venueMode == "reference" && defined(venueRef) => venueRef->{
      ${buildVenueSelection()}
    },
    defined(venueMode) && venueMode == "custom" && defined(customVenueName) => {
      "title": customVenueName
    },
    defined(venueDetails.mode) && venueDetails.mode == "reference" && defined(venueDetails.venueRef) => venueDetails.venueRef->{
      ${buildVenueSelection()}
    },
    defined(venueDetails.mode) && venueDetails.mode == "custom" && defined(venueDetails.customName) => {
      "title": venueDetails.customName
    },
    defined(venue) => venue->{
      ${buildVenueSelection()}
    },
    null
  )`
}

function buildShowingVenueFilterSelection(): string {
  return `"includeInProgramVenueFilter": select(
    defined(venueMode) && venueMode == "reference" => coalesce(includeInProgramVenueFilter, true),
    defined(venueMode) && venueMode == "custom" => false,
    defined(venueDetails.mode) && venueDetails.mode == "reference" => coalesce(venueDetails.includeInProgramVenueFilter, true),
    defined(venueDetails.mode) && venueDetails.mode == "custom" => false,
    defined(includeInProgramVenueFilter) => includeInProgramVenueFilter,
    true
  )`
}

function buildEventOccurrencesSelection(language: Language = 'no'): string {
  const showingTicketInfoField = language === 'en'
    ? '"ticketInfoText": coalesce(ticketInfoText_en, ticketInfoText_no, ticketInfoText)'
    : '"ticketInfoText": coalesce(ticketInfoText_no, ticketInfoText_en, ticketInfoText)';

  return `
    occurrences[]{
      _key,
      ${buildEventDateSelection(language)},
      showings[]{
        _key,
        startTime,
        endTime,
        ${buildShowingVenueProjection()},
        ${buildShowingVenueFilterSelection()},
        ticketType,
        ticketUrl,
        ticketInfoText_no,
        ticketInfoText_en,
        ${showingTicketInfoField},
        ticketStatus
      }
    }
  `
}

function buildTopLevelEventShowingsSelection(language: Language = 'no'): string {
  const showingTicketInfoField = language === 'en'
    ? '"ticketInfoText": coalesce(ticketInfoText_en, ticketInfoText_no, ticketInfoText)'
    : '"ticketInfoText": coalesce(ticketInfoText_no, ticketInfoText_en, ticketInfoText)';

  return `
    showings[]{
      _key,
      ${buildEventDateSelection(language)},
      startTime,
      endTime,
      ${buildShowingVenueProjection()},
      ${buildShowingVenueFilterSelection()},
      ticketType,
      ticketUrl,
      ticketInfoText_no,
      ticketInfoText_en,
      ${showingTicketInfoField},
      ticketStatus
    }
  `
}

function buildEventCardFields(language: Language = 'no'): string {
  const eventTicketInfoField = language === 'en'
    ? '"ticketInfoText": coalesce(ticketInfoText_en, ticketInfoText_no, ticketInfoText)'
    : '"ticketInfoText": coalesce(ticketInfoText_no, ticketInfoText_en, ticketInfoText)';

  return `
    _id,
    _type,
    title_no,
    title_en,
    ${createMultilingualField('title', language)},
    slug_no,
    slug_en,
    "slug": coalesce(slug_no.current, slug_en.current, slug.current),
    excerpt_no,
    excerpt_en,
    ${createMultilingualField('excerpt', language)},
    ${buildEventImageSelection(language)},
    ${buildTopLevelEventShowingsSelection(language)},
    ${buildEventOccurrencesSelection(language)},
    ${buildEventDateSelection(language)},
    eventTime,
    venue->{
      ${buildVenueSelection()}
    },
    ticketingMode,
    ticketType,
    ticketUrl,
    ticketInfoText_no,
    ticketInfoText_en,
    ${eventTicketInfoField},
    ticketStatus,
    eventDateValue,
    eventStartTimeValue,
    publishingStatus,
    scheduledPeriod,
    seo
  `
}

function buildArtistScrollCardFields(language: Language = 'no'): string {
  return `
    _id,
    _type,
    name,
    "slug": slug.current,
    excerpt_no,
    excerpt_en,
    ${createMultilingualField('excerpt', language)},
    instrument_no,
    instrument_en,
    ${createMultilingualField('instrument', language)},
    country,
    ${buildArtistImageSelection(language)},
    publishingStatus,
    scheduledPeriod,
    instagram,
    facebook,
    spotify,
    youtube,
    websiteUrl,
    spotifyUrl,
    instagramUrl,
    seo
  `
}

function buildArticleScrollCardFields(language: Language = 'no'): string {
  return `
    _id,
    _type,
    title_no,
    title_en,
    ${createMultilingualField('title', language)},
    slug_no,
    slug_en,
    "slug": coalesce(slug_no.current, slug_en.current, slug.current),
    excerpt_no,
    excerpt_en,
    ${createMultilingualField('excerpt', language)},
    ${buildArticleImageSelection(language)},
    publishedAt,
    publishingStatus,
    scheduledPeriod
  `
}

function buildComposerScrollCardFields(language: Language = 'no'): string {
  return `
    _id,
    name,
    description_no,
    description_en,
    "image": {
      "image": image{
        asset->{
          _id,
          url,
          metadata {
            dimensions {
              width,
              height,
              aspectRatio
            },
            lqip,
            palette {
              dominant {
                background,
                foreground
              }
            }
          }
        },
        hotspot,
        crop
      },
      "alt": coalesce(imageAlt_no, imageAlt_en, image.alt),
      ${buildImageCreditField(language)}
    }
  `
}

// Nested content intentionally leaves scroll-container references unresolved.
// Resolving them recursively makes detail-page GROQ requests exceed Sanity's
// 300 KB request-body limit on content-heavy pages.
const NESTED_PAGE_CONTENT = `
  ...,
  ${IMAGE_COMPONENT},
  ${VIDEO_COMPONENT},
  ${QUOTE_COMPONENT},
  ${SPOTIFY_COMPONENT},
  ${LINK_COMPONENT},
  ${HEADING_COMPONENT},
  ${BUTTON_COMPONENT},
  ${COUNTDOWN_COMPONENT}`

// Top-level page content resolves scroll-container references up front so the
// common case avoids extra component-level Sanity fetches.
function buildTopLevelPageContent(language: Language = 'no'): string {
  return `
  ...,
  ${IMAGE_COMPONENT},
  ${VIDEO_COMPONENT},
  ${QUOTE_COMPONENT},
  ${SPOTIFY_COMPONENT},
  ${LINK_COMPONENT},
  ${HEADING_COMPONENT},
  ${BUTTON_COMPONENT},
  ${COUNTDOWN_COMPONENT},
  _type == "columnLayout" => {
    ...,
    items[]{${NESTED_PAGE_CONTENT}}
  },
  _type == "contentScrollContainer" => {
    ...,
    "credit": ${language === 'en'
      ? 'coalesce(credit_en, credit_no)'
      : 'coalesce(credit_no, credit_en)'},
    items[]{${NESTED_PAGE_CONTENT}}
  },
  _type == "artistScrollContainer" => {
    ...,
    items[defined(@->)]->{
      ${buildArtistScrollCardFields(language)}
    }
  },
  _type == "eventScrollContainer" => {
    ...,
    items[defined(@->)]->{
      ${buildEventCardFields(language)}
    }
  },
  _type == "articleScrollContainer" => {
    ...,
    items[defined(@->)]->{
      ${buildArticleScrollCardFields(language)}
    }
  },
  _type == "composerScrollContainer" => {
    ...,
    items[defined(@->)]->{
      ${buildComposerScrollCardFields(language)}
    }
  },
  _type == "homepageHeroComponent" => {
    ...,
    links[]{
      _key,
      linkType,
      text,
      description,
      url,
      "internalLink": select(
        linkType == "internal" && defined(internalLink) => internalLink->{
          _type,
          "slug": coalesce(slug_no.current, slug_en.current, slug.current),
          "slug_no": slug_no.current,
          "slug_en": slug_en.current
        }
      )
    }
  },
  _type == "homepageEventCardsComponent" => {
    ...,
    items[defined(@->) && ${REF_PUBLISHED_FILTER}]->{
      ${buildEventCardFields(language)}
    }
  },
  _type == "accordionComponent" => {
    ...,
    panels[]{
      ...,
      content[]{${NESTED_PAGE_CONTENT}}
    }
  },
  _type == "gridComponent" => {
    ...,
    items[]{${NESTED_PAGE_CONTENT}}
  },
  _type == "twoColumnLayout" => {
    ...,
    leftColumn[]{${NESTED_PAGE_CONTENT}},
    rightColumn[]{${NESTED_PAGE_CONTENT}}
  },
  _type == "threeColumnLayout" => {
    ...,
    column1[]{${NESTED_PAGE_CONTENT}},
    column2[]{${NESTED_PAGE_CONTENT}},
    column3[]{${NESTED_PAGE_CONTENT}}
  }`
}

/**
 * Build GROQ projection for event documents with language-aware field coalescing.
 * Includes all event data: titles, dates, venue, artists, composers, tickets, and content.
 *
 * @param language - Target language for field coalescing ('no' or 'en')
 */
const buildEventBaseFields = (language: Language = 'no'): string => `
  ${language === 'en'
    ? '"ticketInfoText": coalesce(ticketInfoText_en, ticketInfoText_no, ticketInfoText),'
    : '"ticketInfoText": coalesce(ticketInfoText_no, ticketInfoText_en, ticketInfoText),'}
  _id,
  _type,
  title_no,
  title_en,
  ${createMultilingualField('title', language)},
  slug_no,
  slug_en,
  "slug": coalesce(slug_no.current, slug_en.current, slug.current),
  excerpt_no,
  excerpt_en,
  ${createMultilingualField('excerpt', language)},
  description_no,
  description_en,
  ${createMultilingualField('description', language)},
  ${buildEventImageSelection(language)},
  ${buildTopLevelEventShowingsSelection(language)},
  ${buildEventOccurrencesSelection(language)},
  ${buildEventDateSelection(language)},
  eventTime,
  venue->{
    ${buildVenueSelection()}
  },
  "artists": artist[defined(@->) && ${REF_PUBLISHED_FILTER}]->{
    _id,
    name,
    "slug": slug.current,
    ${buildArtistImageSelection(language)},
    instrument_no,
    instrument_en,
    ${createMultilingualField('instrument', language)},
    publishingStatus
  },
  "composers": composers[]->{
    _id,
    name,
    description_no,
    description_en,
    ${buildArtistImageSelection(language)}
  },
  ticketingMode,
  ticketType,
  ticketUrl,
  ticketInfoText_no,
  ticketInfoText_en,
  ticketInfoText,
  ticketStatus,
  eventDateValue,
  eventStartTimeValue,
  publishingStatus,
  scheduledPeriod,
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  extraContent_no[]{
    ${buildTopLevelPageContent(language)}
  },
  extraContent_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo,
  spotifyItems[]{
    _key,
    _type,
    spotifyUrl
  }
`

/**
 * Build GROQ projection for artist documents with language-aware field coalescing.
 * Includes artist data: name, instrument, country, image, bio content, and publishing status.
 *
 * @param language - Target language for field coalescing ('no' or 'en')
 */
const buildArtistBaseFields = (language: Language = 'no'): string => `
  _id,
  _type,
  name,
  cardSize,
  excerpt_no,
  excerpt_en,
  ${createMultilingualField('excerpt', language)},
  instrument_no,
  instrument_en,
  ${createMultilingualField('instrument', language)},
  country,
  ${buildArtistImageSelection(language)},
  "slug": slug.current,
  "slug_no": slug,
  "slug_en": slug,
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  publishingStatus,
  scheduledPeriod,
  seo
`

/**
 * Build GROQ projection for article documents with language-aware field coalescing.
 * Includes article data: titles, slugs, excerpt, image, author, and content blocks.
 *
 * @param language - Target language for field coalescing ('no' or 'en')
 */
const buildArticleBaseFields = (language: Language = 'no'): string => `
  _id,
  _type,
  title_no,
  title_en,
  ${createMultilingualField('title', language)},
  slug_no,
  slug_en,
  "slug": coalesce(slug_no.current, slug_en.current, slug.current),
  ${createMultilingualField('excerpt', language)},
  ${buildArticleImageSelection(language)},
  publishingStatus,
  scheduledPeriod,
  publishedAt,
  author->{
    _id,
    name,
    "slug": slug.current
  },
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo
`

/**
 * Build GROQ filter for matching slugs with language priority.
 * For Norwegian: tries slug_no first, then slug_en, then legacy slug.
 * For English: tries slug_en first, then slug_no, then legacy slug.
 * This enables content to be found even when only one language slug exists.
 *
 * @param language - Target language determining slug priority order
 */
const buildSlugMatch = (language: Language = 'no'): string => {
  if (language === 'en') {
    // For English: prioritize slug_en, fallback to slug_no and legacy slug
    return `$slug in [slug_en.current, slug_no.current, slug.current]`
  }
  // For Norwegian (default): prioritize slug_no, fallback to slug_en and legacy slug
  return `$slug in [slug_no.current, slug_en.current, slug.current]`
}

/**
 * Build GROQ projection for slug field with language-aware coalescing.
 * Returns the most appropriate slug for the requested language with fallbacks.
 *
 * @param language - Target language determining coalesce priority
 */
const buildSlugProjection = (language: Language = 'no'): string => {
  if (language === 'en') {
    return `"slug": coalesce(slug_en.current, slug_no.current, slug.current)`
  }
  return `"slug": coalesce(slug_no.current, slug_en.current, slug.current)`
}

const buildSlugFieldSelection = (language: Language = 'no'): string => {
  if (language === 'en') {
    return 'coalesce(slug_en.current, slug_no.current, slug.current)'
  }
  return 'coalesce(slug_no.current, slug_en.current, slug.current)'
}

// Queries
const buildHomepageQuery = (language: Language = 'no') => defineQuery(`*[_type == "homepage" && (
  homePageType == "default" ||
  (
    homePageType == "scheduled" &&
    defined(scheduledPeriod.startDate) &&
    defined(scheduledPeriod.endDate) &&
    scheduledPeriod.startDate <= now() &&
    scheduledPeriod.endDate >= now()
  )
)] | order(
  select(homePageType == "scheduled" => 0, 1) asc,
  scheduledPeriod.startDate desc,
  _updatedAt desc
)[0]{
  _id,
  _type,
  adminTitle,
  ${createMultilingualField('title', language)},
  title_no,
  title_en,
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  homePageType,
  scheduledPeriod,
  "nextScheduledStart": *[
    _type == "homepage" &&
    homePageType == "scheduled" &&
    defined(scheduledPeriod.startDate) &&
    scheduledPeriod.startDate > now()
  ] | order(scheduledPeriod.startDate asc)[0].scheduledPeriod.startDate,
  seo
}`)

// Language-aware query builders
const buildPageBySlugQuery = (language: Language = 'no') => defineQuery(`*[_type == "page" && ${buildSlugMatch(language)} && ${LISTING_FILTER}][0]{
  _id,
  _type,
  ${createMultilingualField('title', language)},
  ${createMultilingualField('excerpt', language)},
  ${buildSlugProjection(language)},
  "slug_no": slug_no.current,
  "slug_en": slug_en.current,
  publishingStatus,
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo
}`)

const buildPageSlugsQuery = (language: Language = 'no') => defineQuery(`*[_type == "page" && defined(${buildSlugFieldSelection(language)}) && ${LISTING_FILTER}]{
  "slug": ${buildSlugFieldSelection(language)}
}.slug`)

// Language-aware query builders for listing pages
const buildProgramPageQuery = (language: Language = 'no') => defineQuery(`*[_type == "programPage" && ${LISTING_FILTER}][0]{
  _id,
  _type,
  ${createMultilingualField('title', language)},
  "slug": slug.current,
  slug_no,
  slug_en,
  ${createMultilingualField('excerpt', language)},
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo,
  "selectedEvents": selectedEvents[defined(@->) && ${REF_PUBLISHED_FILTER}]->{
    ${buildEventCardFields(language)}
  },
  "venueFilterOrder": venueFilterOrder[defined(@->)]->{
    _id,
    title,
    "slug": slug.current
  }
}`)

const buildProgramFilterDataQuery = (language: Language = 'no') => defineQuery(`*[_type == "programPage" && ${LISTING_FILTER}][0]{
  "selectedEvents": selectedEvents[defined(@->) && ${REF_PUBLISHED_FILTER}]->{
    ${buildEventCardFields(language)}
  },
  "venueFilterOrder": venueFilterOrder[defined(@->)]->{
    _id,
    title,
    "slug": slug.current
  }
}`)

const buildArtistPageQuery = (language: Language = 'no') => defineQuery(`*[_type == "artistPage" && ${LISTING_FILTER}][0]{
  _id,
  _type,
  ${createMultilingualField('title', language)},
  "slug": slug.current,
  slug_no,
  slug_en,
  ${createMultilingualField('excerpt', language)},
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo,
  "selectedArtists": selectedArtists[defined(@->) && ${REF_PUBLISHED_FILTER}]->{
    ${buildArtistBaseFields(language)}
  }
}`)

// Helper to build sponsor base fields
const SPONSOR_IMAGE_SELECTION = `
  "logo": logo{
    asset->{
      _id,
      url,
      mimeType,
      metadata {
        dimensions {
          width,
          height,
          aspectRatio
        },
        lqip
      }
    },
    hotspot,
    crop
  }
`

const buildSponsorBaseFields = (): string => `
  _id,
  _type,
  name,
  ${SPONSOR_IMAGE_SELECTION},
  url
`

const buildSponsorPageQuery = (language: Language = 'no') => defineQuery(`*[_type == "sponsorPage" && ${LISTING_FILTER}][0]{
  _id,
  _type,
  ${createMultilingualField('title', language)},
  "slug": slug.current,
  slug_no,
  slug_en,
  ${createMultilingualField('excerpt', language)},
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo,
  "selectedSponsors": selectedSponsors[]->{
    ${buildSponsorBaseFields()}
  }
}`)

const buildArticlePageQuery = (language: Language = 'no') => defineQuery(`*[_type == "articlePage" && ${LISTING_FILTER}][0]{
  _id,
  _type,
  ${createMultilingualField('title', language)},
  "slug": slug.current,
  slug_no,
  slug_en,
  ${createMultilingualField('excerpt', language)},
  content_no[]{
    ${buildTopLevelPageContent(language)}
  },
  content_en[]{
    ${buildTopLevelPageContent(language)}
  },
  seo,
  "articles": select(
    count(selectedArticles) > 0 => selectedArticles[defined(@->) && ${REF_PUBLISHED_FILTER}]->{${buildArticleBaseFields(language)}},
    *[_type == "article" && ${LISTING_FILTER}] | order(publishedAt desc){${buildArticleBaseFields(language)}}
  )
}`)

const buildEventBySlugQuery = (language: Language = 'no') => defineQuery(`*[_type == "event" && ${buildSlugMatch(language)} && ${LISTING_FILTER}][0]{
  ${buildEventBaseFields(language)}
}`)

const buildEventSlugsQuery = (language: Language = 'no') => defineQuery(`*[_type == "event" && defined(${buildSlugFieldSelection(language)}) && ${LISTING_FILTER}]{
  "slug": ${buildSlugFieldSelection(language)}
}.slug`)

const buildArtistBySlugQuery = (language: Language = 'no') => defineQuery(`*[_type == "artist" && slug.current == $slug && ${LISTING_FILTER}][0]{
  ${buildArtistBaseFields(language)},
  instagram,
  facebook,
  spotify,
  youtube,
  websiteUrl,
  spotifyUrl,
  instagramUrl,
  "events": *[_type == "event" && references(^._id) && ${PUBLISHED_FILTER}] | order(${EVENT_ORDER_ASC}){
    ${buildEventBaseFields(language)},
    ticketType,
    ticketUrl,
    ticketInfoText,
    ticketStatus
  }
}`)

const buildArtistSlugsQuery = defineQuery(`*[_type == "artist" && defined(slug.current) && ${LISTING_FILTER}]{
  "slug": slug.current
}.slug`)

const buildArticleBySlugQuery = (language: Language = 'no') => defineQuery(`*[_type == "article" && ${buildSlugMatch(language)} && ${LISTING_FILTER}][0]{
  ${buildArticleBaseFields(language)}
}`)

const buildArticleSlugsQuery = (language: Language = 'no') => defineQuery(`*[_type == "article" && defined(${buildSlugFieldSelection(language)}) && ${LISTING_FILTER}]{
  "slug": ${buildSlugFieldSelection(language)}
}.slug`)

const buildPublishedArticlesQuery = (language: Language = 'no') => defineQuery(`*[_type == "article" && ${LISTING_FILTER}] | order(publishedAt desc){
  ${buildArticleBaseFields(language)}
}`)

const buildPublishedArtistsQuery = (language: Language = 'no') => defineQuery(`*[_type == "artist" && ${LISTING_FILTER}] | order(name asc){
  ${buildArtistBaseFields(language)}
}`)

const buildPublishedEventsQuery = (language: Language = 'no') => defineQuery(`*[_type == "event" && ${PUBLISHED_FILTER}] | order(${EVENT_ORDER_ASC}){
  ${buildEventBaseFields(language)}
}`)

const EVENT_DATES_QUERY = defineQuery(`*[_type == "eventDate" && isActive == true] | order(date asc){
  _id,
  date,
  title_display_no,
  title_display_en,
  "title": coalesce(title_display_no, title_display_en, title_display),
  slug_no,
  slug_en,
  "slug_no": slug_no.current,
  "slug_en": slug_en.current
}`)

const buildEventsByDateQuery = (language: Language = 'no') => defineQuery(`*[_type == "event" && ${PUBLISHED_FILTER} && eventDate._ref == $dateId] | order(${EVENT_ORDER_TIME_ASC}){
  ${buildEventBaseFields(language)}
}`)


const SLUGS_FOR_TYPE_QUERY = defineQuery(`*[_type == $type && (defined(slug.current) || defined(slug_no.current) || defined(slug_en.current))]{
  "params": {
    "slug": coalesce(slug_no.current, slug_en.current, slug.current)
  }
}`)

const buildSearchContentQuery = (language: Language = 'no') => defineQuery(`*[_type in $types && ${LISTING_FILTER} && (
  coalesce(title_no, title_en, title) match $search ||
  coalesce(excerpt_no, excerpt_en, excerpt) match $search
)] | order(_updatedAt desc){
  _id,
  _type,
  ${createMultilingualField('title', language)},
  ${createMultilingualField('excerpt', language)},
  "slug": coalesce(slug_no.current, slug_en.current, slug.current)
}`)

const SITE_SETTINGS_MENU_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  menuItems[]->{
    _id,
    _type,
    "title_no": select(
      _type == "homepage" => coalesce(title_no, "Hjem"),
      _type in ["programPage", "artistPage", "articlePage", "sponsorPage"] => coalesce(title_no, title),
      _type == "page" => coalesce(title_no, title_en, "Page")
    ),
    "title_en": select(
      _type == "homepage" => coalesce(title_en, "Home"),
      _type in ["programPage", "artistPage", "articlePage", "sponsorPage"] => coalesce(title_en, title),
      _type == "page" => coalesce(title_en, title_no, "Page")
    ),
    "slug_no": select(
      _type == "homepage" => "/",
      _type == "programPage" => "/program",
      _type == "artistPage" => "/artister",
      _type == "articlePage" => "/artikler",
      _type == "sponsorPage" => "/sponsorer",
      _type == "page" => "/" + coalesce(slug_no.current, slug_en.current, "")
    ),
    "slug_en": select(
      _type == "homepage" => "/en",
      _type == "programPage" => "/en/program",
      _type == "artistPage" => "/en/artists",
      _type == "articlePage" => "/en/articles",
      _type == "sponsorPage" => "/en/sponsors",
      _type == "page" => "/en/" + coalesce(slug_en.current, slug_no.current, "")
    )
  },
  "symbolLogo": logos[name == "Symbol"][0]{
    name,
    "image": image{
      asset->{
        _id,
        url,
        mimeType
      },
      hotspot,
      crop
    }
  }
}`)

const SITE_SETTINGS_FOOTER_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  email,
  phone,
  address,
  linkUrl,
  openInNewTab,
  organizationName_no,
  organizationName_en,
  newsletterUrl,
  newsletterTitle_no,
  newsletterTitle_en,
  socialMedia[]{
    name,
    url
  },
  favicon{
    asset->{
      _id,
      url,
      mimeType
    }
  },
  "symbolLogo": logos[name == "Symbol"][0]{
    name,
    "image": image{
      asset->{
        _id,
        url,
        mimeType
      },
      hotspot,
      crop
    }
  }
}`)

const SITE_SETTINGS_TEKST_LOGO_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  "tekstLogo": logos[name == "Tekstlogo"][0]{
    name,
    "image": image{
      asset->{
        _id,
        url,
        mimeType
      },
      hotspot,
      crop
    }
  }
}`)

// ============================================================================
// QUERY BUILDER - Public API
// ============================================================================
// Type-safe query builder for all page and content queries.
// Each method returns a QueryDefinition with the query and typed params.
//
// Usage:
//   const { query, params } = QueryBuilder.eventBySlug('concert-2025', 'no');
//   const { data } = await loadQuery<EventResult>({ query, params });
// ============================================================================

export const QueryBuilder = {
  /** Fetch the active homepage (default or scheduled) */
  homepage(language: Language = 'no'): QueryDefinition {
    return {query: buildHomepageQuery(language), params: {}}
  },
  /** Fetch a generic page by its slug */
  pageBySlug(slug: string, language: Language = 'no'): QueryDefinition<{slug: string}> {
    return {query: buildPageBySlugQuery(language), params: {slug}}
  },
  pageSlugs(language: Language = 'no'): QueryDefinition {
    return {query: buildPageSlugsQuery(language), params: {}}
  },
  /** Fetch program listing page with selected events */
  programPage(language: Language = 'no'): QueryDefinition {
    return {query: buildProgramPageQuery(language), params: {}}
  },
  /** Fetch lightweight program listing data for HTMX filtering */
  programFilterData(language: Language = 'no'): QueryDefinition {
    return {query: buildProgramFilterDataQuery(language), params: {}}
  },
  /** Fetch artist listing page with selected artists */
  artistPage(language: Language = 'no'): QueryDefinition {
    return {query: buildArtistPageQuery(language), params: {}}
  },
  /** Fetch article listing page with articles */
  articlePage(language: Language = 'no'): QueryDefinition {
    return {query: buildArticlePageQuery(language), params: {}}
  },
  /** Fetch sponsor page with selected sponsors */
  sponsorPage(language: Language = 'no'): QueryDefinition {
    return {query: buildSponsorPageQuery(language), params: {}}
  },
  /** Fetch a single event by its slug */
  eventBySlug(slug: string, language: Language = 'no'): QueryDefinition<{slug: string}> {
    return {query: buildEventBySlugQuery(language), params: {slug}}
  },
  eventSlugs(language: Language = 'no'): QueryDefinition {
    return {query: buildEventSlugsQuery(language), params: {}}
  },
  /** Fetch a single artist by their slug, including their events */
  artistBySlug(slug: string, language: Language = 'no'): QueryDefinition<{slug: string}> {
    return {query: buildArtistBySlugQuery(language), params: {slug}}
  },
  artistSlugs(): QueryDefinition {
    return {query: buildArtistSlugsQuery, params: {}}
  },
  /** Fetch a single article by its slug */
  articleBySlug(slug: string, language: Language = 'no'): QueryDefinition<{slug: string}> {
    return {query: buildArticleBySlugQuery(language), params: {slug}}
  },
  articleSlugs(language: Language = 'no'): QueryDefinition {
    return {query: buildArticleSlugsQuery(language), params: {}}
  },
  /** Fetch all published articles ordered by date */
  publishedArticles(language: Language = 'no'): QueryDefinition {
    return {query: buildPublishedArticlesQuery(language), params: {}}
  },
  /** Fetch all published artists ordered by name */
  publishedArtists(language: Language = 'no'): QueryDefinition {
    return {query: buildPublishedArtistsQuery(language), params: {}}
  },
  /** Fetch all published events ordered by date and time */
  publishedEvents(language: Language = 'no'): QueryDefinition {
    return {query: buildPublishedEventsQuery(language), params: {}}
  },
  /** Fetch all active event dates for program filtering */
  eventDates(): QueryDefinition {
    return {query: EVENT_DATES_QUERY, params: {}}
  },
  /** Fetch events for a specific date (for program filtering) */
  eventsByDate(dateId: string, language: Language = 'no'): QueryDefinition<{dateId: string}> {
    return {query: buildEventsByDateQuery(language), params: {dateId}}
  },
  /** Fetch all slugs for a document type (for static path generation) */
  slugsForType(type: string): QueryDefinition<{type: string}> {
    return {query: SLUGS_FOR_TYPE_QUERY, params: {type}}
  },
  /** Search content by term across specified document types */
  searchContent(searchTerm: string, types: string[], language: Language = 'no'): QueryDefinition<{search: string; types: string[]}> {
    return {query: buildSearchContentQuery(language), params: {search: `*${searchTerm}*`, types}}
  },
  /** Fetch navigation menu items from site settings */
  siteSettingsMenu(): QueryDefinition {
    return {query: SITE_SETTINGS_MENU_QUERY, params: {}}
  },
  /** Fetch footer content from site settings */
  siteSettingsFooter(): QueryDefinition {
    return {query: SITE_SETTINGS_FOOTER_QUERY, params: {}}
  },
  /** Fetch text logo from site settings */
  siteSettingsTekstLogo(): QueryDefinition {
    return {query: SITE_SETTINGS_TEKST_LOGO_QUERY, params: {}}
  }
} as const

/**
 * Configuration options for Sanity query execution.
 * Controls perspective and token usage for Sanity reads.
 */
export interface QueryOptions {
  /** Content perspective for the query execution context */
  perspective?: 'published' | 'drafts'
  /** Use Sanity CDN for cached responses (automatic based on perspective) */
  useCdn?: boolean
  /** API token for authenticated requests (required for drafts) */
  token?: string
  /** Enable Stega encoding when explicitly needed by a caller */
  stega?: boolean
  /** Request tag used to attribute Sanity usage logs */
  tag?: string
}

/**
 * Build query execution parameters with sensible defaults.
 * Automatically enables CDN for published perspective, disables for drafts.
 *
 * @param options - Query configuration options
 * @returns Normalized parameters for sanityClient.fetch()
 */
export function buildQueryParams(options: QueryOptions = {}) {
  return {
    perspective: options.perspective || 'published',
    useCdn: options.useCdn ?? options.perspective === 'published',
    token: options.token,
    stega: options.stega || false,
    tag: options.tag
  }
}
