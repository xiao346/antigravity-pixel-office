Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = "node """ & dir & "\packages\widget\launch-widget.mjs"" --pos=top-center"
shell.Run cmd, 0, False
