type Props = {
  steps: string[]
}

export default function LoadingSteps({
  steps,
}: Props) {

  if (steps.length === 0) return null

  return (
    <div className="px-6 py-3 border-b border-zinc-800 bg-zinc-950">

      <div className="text-sm text-zinc-400 mb-2">
        Pipeline
      </div>

      <div className="flex flex-wrap gap-2">

        {steps.map((step, index) => (

          <div
            key={index}
            className="
              px-3 py-1 rounded-full
              bg-red-500/20 text-red-400
              text-sm
            "
          >
            ➜ {step}
          </div>

        ))}

      </div>

    </div>
  )
}