import SpinLoader from 'components/vendor/SpinLoader'
import { type ReactNode, useState } from 'react'
import { MdExpandLess } from 'react-icons/md'
import useSWR from 'swr'
import { twMerge } from 'tailwind-merge'

type DetailsBoxProps = {
  // Without a title the box is always open
  title?: ReactNode
  collapsed?: boolean
  onOpen?: () => void
  className?: string
  children?: ReactNode
}

export const DetailsBox = ({
  title,
  collapsed = false,
  onOpen,
  className,
  children,
}: DetailsBoxProps) => {
  const boxClass = twMerge(
    'rounded border border-gray-300 w-full my-8',
    className,
  )

  if (!title)
    return (
      <div className={boxClass}>
        <div className="overflow-x-auto text-sm p-3.5">{children}</div>
      </div>
    )

  return (
    <details
      open={!collapsed}
      onToggle={(e) => e.currentTarget.open && onOpen?.()}
      className={twMerge('group/box', boxClass)}
    >
      <summary className="flex items-center gap-2.5 px-3.5 py-2.5 text-base font-semibold cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        {title}
        <span className="ms-auto flex h-8 w-11 shrink-0 items-center justify-center">
          <MdExpandLess
            aria-hidden
            size={20}
            className="transition-transform rotate-180 group-open/box:rotate-0"
          />
        </span>
      </summary>
      <div className="overflow-x-auto text-sm px-3.5 pb-3.5">{children}</div>
    </details>
  )
}

export type DetailsBoxTableItem = {
  label: string
  value?: ReactNode
}

export const DetailsBoxTable = ({
  title,
  items,
  className,
}: {
  title?: ReactNode
  items: DetailsBoxTableItem[]
  className?: string
}) => (
  <DetailsBox title={title} className={className}>
    {items.map((item) => (
      <div className="flex flex-wrap" key={item.label}>
        <div className="md:w-1/4 font-bold pe-4">{item.label}</div>
        <div className="md:w-3/4 wrap-break-word">{item.value}</div>
      </div>
    ))}
  </DetailsBox>
)

// Collapsed at first; `swrKey` is only fetched once it is opened
export const LazyDetailsBox = <Data,>({
  title,
  swrKey,
  children,
}: {
  title: ReactNode
  swrKey: string
  children: (data: Data) => ReactNode
}) => {
  const [hasOpened, setHasOpened] = useState(false)
  const { data, error, isLoading } = useSWR<Data>(hasOpened ? swrKey : null)

  return (
    <DetailsBox title={title} collapsed onOpen={() => setHasOpened(true)}>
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
