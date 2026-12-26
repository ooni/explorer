import { byOutcome } from './shared'

type HeaderFieldTestKeys = { tampering?: Record<string, boolean> | null }
type RequestLineTestKeys = { tampering?: boolean }

export const httpHeaderFieldManipulation = byOutcome({
  heroIsLabel: true,
  isAnomaly: ({ testKeys }) =>
    Object.values((testKeys as HeaderFieldTestKeys).tampering ?? {}).includes(
      true,
    ),
  anomaly: {
    hero: 'Measurement.Hero.Status.HTTPHeaderManipulation.MiddleboxesDetected',
    summary:
      'Measurement.HTTPHeaderManipulation.MiddleBoxesDetected.SummaryText',
    metadata: 'Measurement.Metadata.HTTPHeaderManipulation.MiddleboxesDetected',
  },
  reachable: {
    hero: 'Measurement.Hero.Status.HTTPHeaderManipulation.NoMiddleBoxes',
    summary: 'Measurement.HTTPHeaderManipulation.NoMiddleBoxes.SummaryText',
    metadata:
      'Measurement.Metadata.HTTPHeaderManipulation.NoMiddleboxesDetected',
  },
})

export const httpInvalidRequestLine = byOutcome({
  heroIsLabel: true,
  isAnomaly: ({ testKeys }) =>
    (testKeys as RequestLineTestKeys).tampering === true,
  anomaly: {
    hero: 'Measurement.Hero.Status.HTTPInvalidReqLine.MiddleboxesDetected',
    summary: 'Measurement.HTTPInvalidReqLine.MiddleboxesDetected.SummaryText',
    metadata: 'Measurement.Metadata.HTTPInvalidReqLine.Middleboxes',
  },
  reachable: {
    hero: 'Measurement.Hero.Status.HTTPInvalidReqLine.NoMiddleBoxes',
    summary: 'Measurement.HTTPInvalidReqLine.NoMiddleBoxes.SummaryText',
    metadata: 'Measurement.Metadata.HTTPInvalidReqLine.NoMiddleboxes',
  },
})
