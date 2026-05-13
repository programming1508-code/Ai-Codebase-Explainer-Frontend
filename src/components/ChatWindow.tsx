type Props = {
  children: React.ReactNode
}

export default function ChatWindow({ children }: Props) {

  return (
    <div className="flex-1 h-screen bg-black text-white flex flex-col">
      {children}
    </div>
  )
}