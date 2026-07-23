import GeneratedContentPanel from './GeneratedContentPanel.jsx'

function SopTab({ selectedDocument }) {
  return (
    <GeneratedContentPanel
      selectedDocument={selectedDocument}
      mode="sop"
      label="SOP"
      requiresLanguage={false}
    />
  )
}

export default SopTab