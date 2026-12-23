interface Props {
  title: string
  body: string
  level?: 'h1' | 'h2'
}

export function SectionHeading({ title, body, level: Heading = 'h2' }: Props) {
  return (
    <div className="section-heading">
      <Heading>{title}</Heading>
      <p>{body}</p>
    </div>
  )
}
