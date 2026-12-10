import {
  ServerAPI,
  ConfirmModal,
  ToastData,
  TextField,
  FilePickerRes,
  DropdownItem,
  DialogCheckbox
} from "decky-frontend-lib"
import { useEffect, useState } from "react"
import { App } from "./apptypes"

import { createAppShortcut, launchApp } from "./appoperations"
import { Settings } from "./settings"

const PROTON_TOOL = 'proton-experimental'
const WINDOWS_EXTENSIONS = ['exe', 'bat', 'cmd', 'com', 'msi']

enum FileAction {
  AddShortcut = 'shortcut',
  Launch = 'launch',
  AddToFavorites = 'favorites',
}

const actionOptions = [
  { data: FileAction.AddShortcut, label: 'Add as shortcut' },
  { data: FileAction.Launch, label: 'Launch once' },
  { data: FileAction.AddToFavorites, label: 'Add to favorites' },
]

export const FileOptionsModal = (props: {closeModal?: CallableFunction, settings: Settings, starApp: CallableFunction, filepath: FilePickerRes, serverAPI: ServerAPI}) => {
  const closeModal = () => { if (props.closeModal) {props.closeModal()} }
  const {settings, starApp, filepath, serverAPI} = props
  const [appName, setAppName] = useState<string>(filepath.path)
  const [compatTool, setCompatTool] = useState<string|undefined>()
  const [action, setAction] = useState<FileAction>(FileAction.AddShortcut)

  useEffect(()=>{
    let filenameWithExtension = filepath.realpath.split(/[\\\/]/).pop() // potentially has an extension
    let filename = filenameWithExtension
    let fileext = ''
    if (filenameWithExtension && filenameWithExtension.lastIndexOf('.') > 0) {
      filename = filenameWithExtension.slice(0, filenameWithExtension.lastIndexOf('.'))
      fileext = filenameWithExtension.slice(filenameWithExtension.lastIndexOf('.')+1, filenameWithExtension.length).toLowerCase()
    }
    let path = filepath.realpath.substring(0, filepath.realpath.length - (filenameWithExtension ? filenameWithExtension.length : 0))
    localStorage.setItem('decky-addtosteam', path)
    let appName = filename || filenameWithExtension || 'MissingAppName'
    setAppName(appName)
    // Pre-select Proton for common Windows file types; the user can change it with the checkbox
    if (WINDOWS_EXTENSIONS.includes(fileext)) setCompatTool(PROTON_TOOL)
  },[])

  const onOK = () => {
    let app: App = {
      name: appName,
      exec: filepath.realpath,
      compatTool: compatTool
    }

    if (action === FileAction.AddShortcut) {
      createAppShortcut(serverAPI, app, settings, "", app.exec)

      let toastData: ToastData = {
        title: 'Added Shortcut',
        body: appName,
        playSound: true,
        showToast: true
      }
      serverAPI.toaster.toast(toastData)
    } else if (action === FileAction.AddToFavorites) {
      //TODO: Doing this looses information about the compat tool. An app should also be able to store data about compat tools.
      starApp(app);
    } else {
      launchApp(serverAPI, app);
    }
  }

  const nameField = <TextField
    label='Name'
    focusOnMount={true}
    value={appName}
    onChange={(e) => setAppName(e.currentTarget.value)}
  />

  return (
    <ConfirmModal
      strTitle='File Options'
      strOKButtonText={action === FileAction.AddShortcut ? 'Add Shortcut' : action === FileAction.AddToFavorites ? 'Add to starred Apps' : 'Launch'}
      closeModal={closeModal}
      onOK={onOK}
      onCancel={closeModal}
      onEscKeypress={closeModal}
    >
      <DropdownItem
        label='Action'
        rgOptions={actionOptions}
        selectedOption={action}
        onChange={(option) => setAction(option.data)}
      />

      { action !== FileAction.Launch && nameField }

      <DialogCheckbox
        label='Run with Proton (Windows program)'
        controlled={true}
        checked={compatTool !== undefined}
        onChange={useProton => setCompatTool(useProton ? PROTON_TOOL : undefined)}
      />
    </ConfirmModal>
  )
}
