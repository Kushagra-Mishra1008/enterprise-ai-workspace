import { Tabs, Tab, Box } from '@mui/material'

function WorkspaceTabs({ tabs, activeTab, onChangeTab, disabled }) {
  return (
    <Box
      sx={(theme) => ({
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: theme.palette.tones.surfaceContainerLow,
        px: 4,
        height: 48,
        display: 'flex',
        alignItems: 'center',
      })}
    >
      <Tabs
        value={activeTab}
        onChange={(e, value) => onChangeTab(value)}
        textColor="primary"
        indicatorColor="primary"
        sx={{
          minHeight: 48,
          '& .MuiTab-root': { minHeight: 48 },
        }}
      >
        {tabs.map((tab) => (
          <Tab
            key={tab}
            label={tab}
            value={tab}
            disabled={disabled}
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '13px', px: 0, minWidth: 0, mr: 8 }}
          />
        ))}
      </Tabs>
    </Box>
  )
}

export default WorkspaceTabs