type Props = {
  children: React.ReactNode
}

export default function ChatWindow({ children }: Props) {
  return (
    /*
      flex-1: fills remaining height in the parent flex column (App.tsx)
      min-h-0: critical — without this, a flex child won't shrink below its
               content size, causing overflow and breaking sticky positioning
      flex flex-col: lets the scroll area + input stack vertically inside
    */
    <div className="flex-1 min-h-0 bg-black text-white flex flex-col">
      {children}
    </div>
  )
}