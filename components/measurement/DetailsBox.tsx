import SpinLoader from 'components/vendor/SpinLoader'
import { type ReactNode, useCallback, useId, useState } from 'react'
import { MdExpandLess } from 'react-icons/md'
import useSWR, { type Fetcher, type Key, type SWRConfiguration } from 'swr'
import { twMerge } from 'tailwind-merge'

type DetailsBoxProps = {
  title?: ReactNode
  content?: ReactNode
  collapsed?: boolean
  children?: ReactNode
  className?: string
  onOpen?: () => void
} & Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title' | 'content' | 'children' | 'onOpen'
>

export const DetailsBox = ({
  title,
  content,
  collapsed = false,
  children,
  className,
  onOpen,
  ...rest
}: DetailsBoxProps) => {
  const [isOpen, setIsOpen] = useState(!collapsed)
  const bodyId = useId()

  const onToggle = useCallback(() => {
    if (!isOpen) onOpen?.()
    setIsOpen(!isOpen)
  }, [isOpen, onOpen])

  return (
    <div
      className={twMerge(
        'rounded border border-gray-300 w-full my-8',
        className,
      )}
      {...rest}
    >
      {title && (
        <div
          className="flex items-center gap-2.5 px-3.5 py-2.5 text-base font-semibold cursor-pointer"
          onClick={onToggle}
        >
          {title}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={bodyId}
            aria-label={typeof title === 'string' ? title : undefined}
            className="ms-auto flex h-8 w-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <MdExpandLess
              aria-hidden
              size={20}
              className={`transition-transform ${isOpen ? '' : 'rotate-180'}`}
            />
          </button>
        </div>
      )}
      <div
        id={bodyId}
        className={twMerge(
          'overflow-x-auto text-sm',
          title ? 'px-3.5 pb-3.5' : 'p-3.5',
          isOpen ? 'block' : 'hidden',
        )}
      >
        {content || children}
      </div>
    </div>
  )
}

export type DetailsBoxTableItem = {
  label: string
  value?: ReactNode
}

type DetailsBoxTableProps = {
  title?: ReactNode
  items: DetailsBoxTableItem[]
  className?: string
}

export const DetailsBoxTable = ({
  title,
  items,
  className,
}: DetailsBoxTableProps) => (
  <DetailsBox
    title={title}
    className={className}
    content={items.map((item, index) => (
      <div className="flex flex-wrap" key={index}>
        <div className="md:w-1/4 font-bold pe-4">{item.label}</div>
        <div className="md:w-3/4 wrap-break-word">{item.value}</div>
      </div>
    ))}
  />
)

type LazyDetailsBoxProps<Data = unknown, SWRKey extends Key = Key> = {
  title?: ReactNode
  swrKey: SWRKey
  fetcher: Fetcher<Data, SWRKey>
  children: (data: Data) => ReactNode
  className?: string
  swrOptions?: SWRConfiguration<Data, Error, Fetcher<Data, SWRKey>>
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'content' | 'children'>

/**
 * Collapsed by default. Fetches via SWR only after the first expand; cached
 * data is kept when the box is closed and reopened.
 * `children` is a render function `(data) => node`.
 */
export const LazyDetailsBox = <Data, SWRKey extends Key = Key>({
  swrKey,
  fetcher,
  swrOptions,
  children,
  ...rest
}: LazyDetailsBoxProps<Data, SWRKey>) => {
  const [hasOpened, setHasOpened] = useState(false)

  const { data, error, isLoading } = useSWR(
    hasOpened ? swrKey : null,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false, ...swrOptions },
  )

  return (
    <DetailsBox collapsed onOpen={() => setHasOpened(true)} {...rest}>
      {isLoading && (
        <div className="flex justify-center py-4">
          <SpinLoader />
        </div>
      )}
      {error && <div>{error.message || 'Failed to load content'}</div>}
      {!isLoading && !error && data != null && children(data)}
    </DetailsBox>
  )
}
