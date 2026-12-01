// data_obr.js: diagram content, written out as plain data.
//
// Two sections:
//   1. COLUMNS: what is in each column (pure content, no connections)
//   2. LINKS:   which items are connected (pure connections, no layout)
//
// Rules:
// - Each item id must be unique across all columns.
// - An item is either a plain string "ID", or { id, label, text }:
//     id    = used by links (must be unique)
//     label = shown in the box (optional, defaults to id)
//     text  = shown in the detail panel on hover (optional)
// - Optional table in the hover box (for item objects only). You can combine item.text and table.
//     table: { testName, description, text, columns: ["Test Steps", "Expected Results"],
//              rows: [ ["step 1", "result 1"], ["step 2", "result 2"] ] }
//   testName, description, text (notes) are optional. Each row lines up with columns.
// - A link only needs { from, to }. Links may skip columns.
// - TC -> requirement links may add verify: "full" | "partial" (drives checkmarks on L3/L2).
// - Requirement items may set coverage: "full" | "partial" | "none" to override auto; omit or "auto" to derive from TC links.
// - fixed: true keeps the items in the order listed; false lets the optimizer reorder them.

const ALLUVIAL = {
  options: {
    optimize: true,
    passes: 8,
    nodeWidth: 160,
    nodeHeight: 25,
    nodeGap: 8,
    columnGap: 80
  },

  // ============================================================ COLUMNS
  columns: [
    { id: "unit", label: "Unit tests", fixed: false, items: [
        { id: "test-001", label: "three_readings_below_5_begin_the_low_battery_shutdown" },
        { id: "test-002", label: "an_automatic_shutdown_sends_the_safe_state_and_its_fallback_only_once" },
        { id: "test-003", label: "a_user_shutdown_stops_stim_first_then_asks_the_modules_and_publishes_the_outcome"},
        { id: "test-004", label: "a_shutdown_with_power_off_arms_the_exit_and_writes_the_request_once_after_every_module"},
        { id: "test-005", label: "the_checks_refuse", text: "only tests that a non-standby safe-state is refused"},

    ] },
    { id: "medium", label: "Medium", fixed: true, items: [
        { id: "med-radxa", label: "Radxa", text: "Runs on Radxa hardware" },
        { id: "med-docker", label: "Docker", text: "Runs in Docker / compose stack" },
        { id: "med-unit", label: "Unit tests", text: "Runs as an automated unit test" },
        { id: "med-pps", label: "Progr. Power Supply", text: "Requires a programmable power supply" },
        { id: "med-pc-sm-platform", label: "PC SM Platform", text: "Test on the platform the PC SM uses (e.g., SW-ACQ-15 or SW-DEC-05 require it)" }

    ] },
    { id: "tc", label: "TC", fixed: true, items: [
        { id: "TC-001", label: "TC-001", table: {
            testName: "System Manager Loss Handling",
            description: "Test system behavior for safe handling of a system manager loss",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and verify the system reaches Ready",
                    "1. System manager logs phases Launching, Connecting, Positioning, and Ready and corresponding audio announcements"],
                ["2. Simulate a long press (electrically or mechanically)", "2. System manager logs a long press"], 
                // TODO inconsistent with other sequences where 2. and 3. would be combined!
                ["3. Verify the system reaches Active", "3. System manager logs phase Active"],
                ["4. Send SIGKILL to the system manager", "4. Systemd records the system manager with ExecMainStatus=9"],
                ["5. Verify mock stim-core receives the safes-state command",
                    "5. Mock stim-core logs the receipt of the safe-state command"]
            ]
        } },
        // of course this could also be varified as part of TC-001 but we need to do some separations
        { id: "TC-002a", label: "TC-002a", table: {
            testName: "Automatic Start Sequence",
            description: "Test execution of automatic start sequence",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock-stim core, a mock controller, and a predefined power consumption sequence for obr-acqusition",""],
                ["2. Verify the system enters enters positioning on its own", "2. System manager logs all connected events with the corresponding audios and obr-acquisition logs the receipt of the start-postioning command"],
                ["3. Verify tables are uploaded to mock stim-core", "3. System manager logs upload succeeded"],
                ["4. Verify the power consumption values", "4. System Manager logs the predefined power consumption values"],
                ["5. Verify the system enters phase Ready automatically once power average power consumption crosses 25 mA for 5 s", 
                    "5. Acquisition logs receipt of stop_positioning and start_acquisition after current > 25 mA for 5 s. System manager logs phase Ready"]
            ]
        } },
        // TODO decide between A and B
        { id: "TC-002b", label: "TC-002b", table: {
            testName: "Automatic Start Sequence",
            description: "Test execution of automatic start sequence",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock-stim core, a mock controller, and a predefined power consumption sequence for obr-acqusition",""],
                ["2. Verify the system enters enters positioning on its own", "2. System manager logs all connected events with the corresponding audios and obr-acquisition logs the receipt of the start-postioning command"],
                ["3. Verify tables are uploaded to mock stim-core", "3. System manager logs upload succeeded"],
                ["4. Verify the power consumption values", "4. System manager logs the predefined power consumption values"],
                ["5. Verify the system enters phase Ready automatically once power average power consumption crosses 25 mA for 5 s", 
                    "5. Acquisition logs receipt of stop_positioning and start_acquisition after current > 25 mA for 5 s. System manager logs phase Ready"],
                ["6. Simulate a WiCap lost", "6. System manager logs WiCap lost and corresponding audio"],
                ["7. Verify steps 2. to 5. are automatically executed again", "7. The same log sequence defined in 2. to 5."]
            ]
        } },
        { id: "TC-003", label: "TC-003", table: {
            testName: "Test Battery handling",
            description: "Test Battery handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim core, a mock controller, an observer node subscribing to the publications of system manager, and a mock I2C backend with a predefined battery voltage sequence with corresponding battery % values",
                    "1. System manager logs phase Ready"],
                ["2. Verify the system manager publishes battery values according to predefined sequence, CPU load, memory use, disk use, temperature at least every 5 s", // TODO req. changed to 10
                    "2. Observer node detects battery values according to predefined sequence, CPU load, memory use, disk use, temperature at least every 5 s"],
                ["3. Simulate a battery below 5% and verify the system announces and executes a shutdown", "System manager logs audio announcement and starts shutdown sequence"]
            ]
        } },

        // TODO do we need to test this terminate path? depending on what we use it might be systemd, not a node itself but the node itself also has it
        { id: "TC-004", label: "TC-004", table: { 
            testName: "Shutdown Behavior",
            description: "Test system behavior during shutdown",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Execute steps 1. to 3. of TC-001","1. The same log sequence defined in steps 1. to 3. of TC-001"],
                ["2. Simulate a 2 s shutdown button press (electrically or mechanically)", "2. System manager logs shutdown-request and corresponding audio"],
                ["3. Verify mock stim-core receives the stop command", "3. Mock stim-core logs the receipt of the stop command"],
                ["4. After the system has shutdown, reboot", "4. System manager logs phase Ready"],
                ["5. Verify each module exited within 30 s", "5. Timing difference (computed based on the journald logs of the previous session) between shutdown command and modules exiting is <30 s"]
            ]
        } },
        { id: "TC-005", label: "TC-005", table: { 
            testName: "Invalid Configuration Handling",
            description: "Test system behavior with invalid configs",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and invalid safe-state", "1. System manager logs session refused, error, alert audio, and audio reason for error"],
                ["2. Launch the system with mock-stim-core and invalid config parameter", "2. System manager logs session refused, error, alert audio, and audio reason for error"],
                ["3. Repeat 2. with invalid configs for each parameter", "3. System Manager logs session refused, error state and audio, alert audio, and audio reason for error"]
            ]
        } },
        { id: "TC-006a", label: "TC-006a", table: { 
            testName: "Countdown Handling",
            description: "Test countdown handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core a and mock controller","1. System manager logs phase Ready"],
                ["2. Simulate a long press", "2. System manager logs a long press"],
                ["3. Verify the system enters phase Countdown and audio starts playing", "3. System manager logs phase Countdown and spoken audio"],
                ["4. Simulate a long press (electrically or mechanically) during phase Countdown", "4. System manager logs a long press"],
                ["5. Verify the system aborts the Countdown and reaches Ready", "5. System manager logs Countdown aborted, the aborted cue, followed by phase and cue Ready"],
                ["6. Repeat 2. to 5. for a single and double press", "The same log sequence defined in 2. to 5."]
            ]
        } },
        { id: "TC-006b", label: "TC-006b", table: { 
            testName: "Countdown Handling",
            description: "Test countdown handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller","1. System manager logs phase Ready"],
                ["2. Simulate a long press (electrically or mechanically)", "2. System manager logs a long press"],
                ["3. Verify the system enters phase Countdown and audio starts playing", "3. System manager logs phase Countdown and spoken audio"],
                ["4. Simulate a long press during phase Countdown", "4. System manager logs a long press"],
                ["5. Verify the system aborts the Countdown and reaches Ready", "5. System manager logs Countdown aborted, the aborted cue, followed by phase and cue Ready"],
                ["6. Repeat 2. to 5. for a single and double press", "6. The same log sequence defined in 2. to 5."]
            ]
        } },
        { id: "TC-007", label: "TC-007", table: { 
            testName: "State Machine",
            description: "Test state machine behavior",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and mock decoder with predefined prediction sequence","1. System manager logs phase Ready"],
                ["2. Simulate a double press (electrically or mechanically) and verify the press is ignored", "2. System manager logs double press, plays the ignored cue, and phase Ready"],
                ["3. Simulate a single press and verify phase DecoderEval with correctly spoken predictions", "3. System manager logs single press, phase DecoderEval, and sounds according to predictions"],
                ["4. Simulate a double press, verify the press is ignored, and phase stays DecoderEval with correctly spoken predictions", "4. System manager logs double press, plays the ignored cue, phase DecoderEval, and sounds according to predictions"],
                ["5. Simulate a single press", "5. System manager logs single press and phase Ready"],
                ["6. Simulate a single press and verify phase DecoderEval with correctly spoken predictions", "6. System manager logs single press, phase DecoderEval, and sounds according to predictions"],
                // TODO DecoderEval technically does not qualify for timing
                // TODO neither does Countdown qualify for timing
                ["6. Simulate a long press and verify phase change to Active via Countdown", "6. System manager logs a long press, phase Countdown, and eventually phase Active"],
                // to standby w/o a device lease!!!
                ["7. Simulate system manager loses the stim-core lease", "7. System manager logs lease lost"],
                // normally repeated for all presses explictely but I think this is better TODO
                ["8. Simulate any press and verify the standby command is sent within 2 s, phase becoming Standby", "8. System manager logs the corresponding press, command sent within 2 s, phase Standby with corresponding audio"],
                ["9. Verify the phase does not become Active", "8. System manger does not log phase Active"], // GSM-21
            ]
        } },
        { id: "TC-008", label: "TC-008", table: { 
            testName: "Start Conditions",
            description: "Test stimulation refusal if conditions not met",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller", "1. System manager logs phase Ready"],
                ["2. Simulate a long press and verify phase change", "2. System manager logs a long press, phase Countdown, and eventually phase Active"],
                ["3. Simulate any press and verify the phase becomes Standby", "3. System manager logs the corresponding press and phase Standby with corresponding audio"],
                ["4. Simulate a long press with invalid start condition", "4. System manager logs a long press, the NotSent or Ignored sound, and eventually phase Standby"],
                ["5. Repeat 4. for every start condition of the start table in SWDS, without a device lease for the mock stim-core, and with an incorrectly set controller",
                    "5. System manager logs a long press, the NotSent or Ignored sound, and eventually phase Standby"],
                ["6. Simulate a single press and verify the press is ignored", "6. System manager logs single press and ignored cue"],
                ["7. Simulate a double press and verify phase change to Ready", "7. System manager logs double press and phase Ready with corresponding audio"],
                ["8. Verify the phase is never Active during 3. and 7. ", "8. System manager does not log phase Active during 3. to 7."]
                // todo verify no active occurs after step 3, and do the double to go from standby down and the single in standby being ignored
            ]
        } },
        { id: "TC-009", label: "TC-009", table: { 
            testName: "Archiver Loss Handling",
            description: "Test archiver loss handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller", "1. System manager logs phase Ready"],
                ["2. Simulate a long press and verify phase change", "2. System manager logs a long press, phase Countdown, and eventually phase Active"],
                //["3. Send SIGKILL to the archiver", "3. Systemd records the archiver with ExecMainStatus=9"],
                ["3. Simulate free space on SD card falls below 512 MiB", "3. System manager logs the archiver reporting the fault with the right cause"], // instead of sigkill to cover SW-arc-04
                ["4. Verify phase stays Active and archiver loss announcement", "4. System manager logs phase Active and archiver loss audio"],
                ["5. Simulate a system restart and verify archiver loss announcement at startup", "5. System manager logs audio announcement before phase Ready"]
            ]
        } },
        { id: "TC-010", label: "TC-010", table: { 
            testName: "Archiver Start Conditions",
            description: "Test archiver start conditions handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and invalid archiver configs ", ""],
                ["2. Verify system error and audio announcement", "2. System manager logs phase Error and error and/or alert sound"],
                ["3. Repeat 1. and 2. with all possible invalid configs", "The same logs sequence defined in 1. and 2."],
                ["4. Launch the system with a mock stim-core, a mock controller, and less than 2 GiB of free space.", ""],
                ["5. Verify system error and audio announcement", "System manager logs fault that names the cause, phase Error, and error and/or alert sound"]
            ]
        } },
        { id: "TC-011", label: "TC-011", table: { 
            testName: "Abnormal End",
            description: "Test system behavior abnormal end",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, a live external logging of journald logs, and high frequency stdout prints", "1. System manager logs phase Ready"],
                ["2. Reduce the system power supply to 0V", ""],
                ["3. Increase the system power supply to 3.7 V", "3. System manager logs abnormal shutdown announcement, then phase Ready"],
                ["4. Verify the archiver lost at most 5 s of recorded data", "4. Timing difference between last archiver log and last journald log taken from the live view is <5 s"]
            ]
        } },
        { id: "TC-012", label: "TC-012", table: { 
            testName: "Safe-State",
            description: "Test Standby when fault in Active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller", "1. System manager logs Ready"],
                ["2. Simulate a long press and verify phase change", "2. System manager logs a long press, phase Countdown, and eventually phase Active"],
                ["3. Simulate system manager loses the stim-core lease", "3. System manager logs lease lost"],
                // ["4. Send SIGKILL to acquisition", "4. Systemd records the acquisition with ExecMainStatus=9"],
                // TODO w.r.t. what is the 500 ms? 
                // ["5. Verify system manager commands mock-stim core to Standby within 500 ms", "5. System manager logs sending of Standby command within 500 ms of the acquisition loss log"],
                ["4. Simulate acquisition sending a fault to system manager", "5. System manager logs receival of fault and error sound"],
                ["5. Verify system manager commands mock-stim core to Standby within 500 ms", "5. System manager logs sending of Standby command within 500 ms of the receipt of acquisition loss log"],
                ["6. Simulate acquisition sending end of fault to system manager", "6. System manager logs receivel of fault cleared"],
                ["7. Verify system enters phase Standby and does not become Active afterwards", "7.System manager logs phase Standby and no Active after phase Error/Standby"]
            ]
        } },
        { id: "TC-013", label: "TC-013", table: { 
            testName: "Audio Failures",
            description: "Test system behavior for audio failures",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and simulate the audio output not opening or sound being unable to play", "1. System manager logs phase Error and alert sound"],
                ["2. Repeat 1. with different audio failures", "2. System manager logs phase Error and alert sound"],
                ["3. Launch the system with a mock stim-core, a mock controller, and functional audio", "3. System manager logs phase Ready"],
                ["4. Simulate a long press and verify phase change", "4. System manager logs a long press, phase Countdown, and eventually phase Active"],
                ["5. Simulate a long press with the audio output not opening or sound being unable to play", "5. System manager logs phase Error"],
                ["6. Simulate press of buttons and verify no state/phase change", "System manager does not log any phase changes, alert and shutdown logged after 10 s"], // after 10 s in this audio error we alert and shtudown fyi
                ["7. Repeat 3. to 5. but clear audio error after < 10 s", "Log sequence from 3. to 5. with phase Standby after clearing the fault"],
                ["8. Varify the phase does not become Active after the audio fault injection", "System manager does not log Active after the Error"]
            ]
        } },
        { id: "TC-014", label: "TC-014", table: { 
            testName: "Standby Unreachable",
            description: "Test system behavior for Standby Unreachable",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller", "1. System manager logs Ready"],
                ["2. Simulate a long press and verify phase change", "2. System manager logs a long press, phase Countdown, and eventually phase Active"],
                ["3. Simulate any press and mock stim-core refusing Standby", "System manager logs corresponding press, repeated Standby commands every second, alert cue and shutdown after 5 tries"]
            ]
        } },
        { id: "TC-015", label: "TC-015", table: { 
            testName: "Archiver Handling",
            description: "Test archiver handling",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and a temporary module streaming predefined data (incl. data the archiver can not identify) which the archiver subscribes to exlusively and log the UTC start time to stdout", 
                    "1. System manager logs Ready, archiver logs recording started"],
                ["2. Command archiver to stop recording (log to stdout)", "2. System manager logs archiver stopped"], 
                ["3. Request status from archiver", "3. System manager logs receipt of information about recording status (idle), session path, bytes written, drops and gaps"],
                ["4. Command acrhiver to restart recording (log to stdout)", "4. System manager logs archiver started."],
                ["5. Request status from archiver", "5. System manager logs receipt of information about recording status (running), session path, bytes written, drops and gaps"],
                ["6. Reboot the system after having played the predefined sequence and reboot", "6. System manager logs Readys"],
                ["7. Verify the archiver's last session is written as required", "7. The recorded session is saved to its own directory below the configured root directory together with the configuration record of the session and the UTC start time of the previous journald log and archiver start time agree with reasonable precision (TODO do these come from the same clock?),  "],
                ["8. Verify the archiver logs the required information",
                    "8. The archiver logs each message with its log time, the publish time given by the temporary module with a resolution of 1 ns and for array messages with their sequence number, source time, and index label. The recording gaps are visible and correspond to the logged start and stop times from the corresponding journald file"],
                ["9. Verify messages not identifiable show a sequence gap", "9. Archiver logs show gaps as expected based on predefined sequence sent"]
            ]
        } },
        { id: "TC-016", label: "TC-016", table: { 
            testName: "System Manager Startup",
            description: "Test behavior for system manager startup",
            text: "TODO: Two options, depending on whether we add another startup sound to GSM and must determine what 30 s is relative to.",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                // ssh-ing into it takes time so relying on live logs after a startup means we lose data. However, we want live logs to react quickly. Thus, once ssh-ed into it, get logs since start + live
                ["1. Launch the system with a mock stim-core, a mock controller and live view of journald (after ssh-ing, get live view and logs since start)", "1. System manager logs Ready"],
                ["2a. Verify startup sounds played within 30 s", "2a. TODO: time synced after bootup sometimes I think No clue how this jump is handled. Compare time of first systemd log to startup sound log and GSM's POST passed log"], // assumes startup sound in gate
                ["2b. Verify startup sounds played within 30 s", "2a. Compare time of first systemd log to GSM logging startup sound"], // assumes startup sound asserted in GSM
  
            ]
        } },
        { id: "TC-017", label: "TC-017", table: { 
            testName: "Axon Mesh",
            description: "Test system behavior related to the axon mesh",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, a temporary observer module, a temporary publisher module with a pre-defined (latched) notifications sequence, a prolonged launching timeout in system manager, and a temporary module not named in axon's config file", 
                    "1. Axon tries to connect each node to the mesh, the system manager's launching timeout does not fire, the temporary module not named in the config does not join the mesh"],
                ["2. Simulate the observer not joining the axon mesh and the publisher module sending a notification on its latched topic", 
                    "2. Axon retries to connect the observer module"],
                ["3. Simulate the observer now joining after the publisher module has already published notifications from the latched topic", 
                    "3. The observer joins the mesh and receives the last notification of the latched topic from the publisher module and each module on the mesh is notified of the observer joining"],
                ["4. Verify notifications work as intended", 
                    "4. The observer receives the publisher's notifications in the order they were published as defined in the predefined sequence"],                
                ["5. Simulate the observer losing the connection to the axon mesh and the publisher module sending a notification on its latched topic", 
                    "5. Each node is notified of the observer leaving the mesh within 5 s, axon retries to connect the observer module"],
                ["6. Simulate the observer now re-joining the axon mesh", 
                    "6. Each node is notified of the observer joining the mesh and the observer receives the last notification of the latched topic from the publisher module"],  
            ]
        } },
        { id: "TC-018", label: "TC-018", table: { 
            testName: "Axon Communication",
            description: "Test axon's communciation features",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and a temporary observer module subscribing i) to the stream of a temporary publisher module with a pre-defined publisher (stream, RPCs, and notifications) sequence, ii) the stream of the decoder and acquisition module iii) to the publisher's broadcast command, and a second temporary observer also subscribing to the publisher's broadcast command", 
                    ", system manager reports Ready"],
                ["2. Verify notifications work as intended", 
                    "2. The observer receives the publisher's notifications in the order they were published as defined in the predefined sequence"],    
                ["3. Simulate and verify the healthy RPC path from the publisher to the observer module", 
                    "3. Axon serves the request and returns a reply to the publisher within the publisher's timeout plus 500 ms"],
                ["4. Simulate a handler and timeout error for the RPC path from the publisher to the observer module and verify intended behavior", 
                    "4. Axon serves the request and returns a handler or timeout error to the publisher within the publisher's timeout plus 500 ms"],
                ["5. Verify streaming works as intended", 
                    "5. The observer receives the correct header (with channel names, data type and nominal rate) of the publisher module's stream before the correct data stream sequence starts and each chunk receives the observer module within 100 ms"],
                ["6. Verify acquisition streaming works as intended", 
                    "6. The observer receives the correct header (with channel names, sampling rate, and samples per chunk) of the acquisition module's stream before the data stream starts"],
                ["7. Verify chunk numbering works as intended", 
                    "7. The observer receives chunks from the publisher's stream with consecutive numbering unless a chunk from the predefined sequence was lost"],
                ["8. Verify acquisition chunk labelling", "8. Acquisition labels every chunk with its segment number and the index of its first sample"],
                ["9. Verify source time and timestamp handling", 
                    "9. Corresponding chunk from acquisition's and decoder's streams carry the source time from a monotonic clock acquisition stamped it with"],
                ["10. Verify broadcast command handling works as intended", 
                    "10. Axon delivers the broadcast command from the publisher module to both observer modules and returns an acknowledgement to the publisher"],
                ["11. Publisher module sends a get_status request to observer module",
                    "11. Axon answers the publisher's request within 1 s with the status of the framework and the status of the observer node"],
                ["12. Send SIGKILL to the second temporary observer and verify communication keeps working", 
                    "12. The axon mesh detects the module leaving, the first observer module keeps receiving the predefined notification, broadcast, and stream from the publisher"]
            ]
        } },
        { id: "TC-019", label: "TC-019", table: { 
            testName: "Node States",
            description: "Test node states behavior",
            text: "increasing watchdog interval requires a drop in, then daemon reload, then SM restart. Is that okay?",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, a temporary test module with a predefined notification sequence, an operator client on the loopback interface, and a longer Systemd Watchdog timeout for system manager", 
                    "1. The operator client discovers the nodes and system manager holds the device lease for stim-core"],
                ["2. Verify every node runs through defined steps", "2. Every node runs through configure, start, periodic tick"],
                ["3. Verify the operator can subscribe to notifications from the test module and call the test module's RPCs", 
                    "3. The operator detects the test module's notifications with the correkill -CONT to sct predefined sequence and can send RPCs to the test module"],
                ["4. Send kill -STOP to system manager to freeze the process and verify the device lease for stim-core does not get renewed", "4. The lease is freed no later than its time to live after the last renewal"],
                ["5. Send kill -CONT to system manager to unfreeze the process and verify system manger gets the lease back", "5. System manger holds the device lease for stim-core"],
                ["6. Attempt assigning a second lease for the stim-core device to the test module", "6. Assigning a second lease for the stim-core device is refused"],
                ["7. Stimulate a shutdown and verify intended behavior", "7. Each module goes into the shutdown state and ends the process with exit code 0"]
            ]
        } },
        //{ id: "TC-020", label: "TC-020", table: { 
        //    testName: "Connecting and Positioning",
        //    description: "Test acquisition behavior during discovery, connecting, and positioning",
        //    columns: ["Test Steps", "Expected Results"],
        //   rows: [
        //        ["1.", "1."],
        //        ["2. ", "2."],
        //    ]
        //} },
        { id: "TC-020", label: "TC-020", table: { 
            testName: "Launching, Connection, Saving, and Shutdown",
            description: "Verify connection handling for (un)healthy paths, data saving, and shutdown behavior",
            text: "TODO in general when we run these tests with the real SM, etc. we need to make sure no launching, connecting, etc. timeouts fire. TODO do we even run this with SM?",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock container, and acquisition with a configured terminal and an sevearl implant calibration file where only one matches the RFID, and a mock backend with a predefined ECoG sequence", 
                    "1. Terminal and implant connect, load onto it the calibration file that matches its RFID, each connection reported"],
                ["2. Launch the system as in step 1., but simulate the terminal not being found", "2. Acquisition scans for the terminal at least every 500 ms, acquisition reports a fault after configured connection timeout, system manager logs phase error and corresponding audio"],
                ["3. Launch the system as in step 1., but simulate the implant not being found", 
                    "3. After 5 s acquisition scans for the implant using its configured RFID, implant connection fails report a transient RF error (acquisition reports a fault at configured timeout), 5 connection attemps logged in total, system manager logs phase error and corresponding audio"],
                ["4. Launch the system as in step 1., but with several non-matching calibration files", "4. Implant connects without calibration and reports so"],
                ["5. Launch the system as in step 1., but with setting-values outside the allowed values of its SWDS", "5. Acquisition refuses to start"],
                // TODO how to do this shutdown? should I rather say send a shutdown command instead of this?:
                ["6. Launch the system as in step 1.", "6. The system reaches phase Ready"], // includes acq. being active (ie acquiring data)
                ["7. Verify acquisition records the data in SMR and RAW formats","7. The correct predefined data is saved in SMR and RAW formats"],
                ["8. Simulate a shutdown (resulting in a shutdown command to acquisition)", "8. Acquisition stops acquisition, disconnects every implant and every terminal before it returns"]
            ]
        } },
        { id: "TC-021", label: "TC-021", table: { 
            testName: "Positioning, Disconection, and Tests",
            description: "Test acquisition behavior for positioning, disconnection events and throughput/latency test requests",
            text: "TODO not really sure how to best test this in an automatic way. Potentially need to launch this with longer timeouts on phases too!",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, with implant not yet able to connect",
                    "1. System manager logs phase Connecting, table upload to mock stim-core succeeds"],
                ["2. Send start-acquisition to obr-acquisition", "2. Obr-acquisition logs refusal of start-acquisition command"],
                ["3. Connect implant and simulate power consumption < 25 mA", "3. System manager logs phase Positioning and obr-acquisition sends power consumption values at least every 500 ms"],
                ["4. Send start-acquisition to obr-acquisition", "4. Obr-acquisition logs refusal of start-acquisition command"],
                ["5. Simulate power consumption > 25 mA for > 5 s", "5. System manager logs success and phase Ready, obr-acquisition logs state idle followed by acquisition"],
                ["6. Send stop-acquisition to obr-acquisition", "6. Obr-acquisition logs idle, system manager logs phase positioning and sending of start-positioning"],
                ["7. Simulate power consumption < 25 mA and request obr-acquisition to run throughput and latency tests", 
                    "7. Obr-acquisition returns results of throughput and latency tests, and sends power consumption values at least every 500 ms"],
                ["8. Simulate power consumption > 25 mA for > 5 s", "8. System manager logs success and phase Ready, obr-acquisition logs state idle followed by acquisition"],
                ["9. Request obr-acquisition to run throughput and latency tests", "9. Obr-acquisition refuses the request"],
                ["10. Simulate terminal or implant disconnection", 
                    "10. Obr-acquisition stops acquisition or positioning, reports the disconnection (system manager logs receipt of corresponding notification) and searches for implant again"],
                ["11. Reconnect terminal/implant and simulate power consumption > 25 mA for > 5 s during Positioning", "11. System manager logs phase Ready"],
                    ["12. Verify implant monitoring", "12. Obr acquisition reports supply voltage and current at least every 5 s and its temperature at least every 20 s"],
                ["13. Simulate implant voltage below 3.05 V", "13. Obr-acquisition raises an alert"],
            ]
        } },
        { id: "TC-022", label: "TC-022", table: { 
            testName: "ECoG Handling",
            description: "Test behavior for ECoG handling",
            text: "TODO: does the test need to change when running on med-pc-sm-platfrom? (not really sure how anything works there)",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock-stim core and a mock controller", "1. System manager logs phase Ready"],
                // TODO do we need to use simulated data to cross check what it computes or not?
                ["2. Verify ECoG acquisition and streaming according to the configuration", 
                    "2. Obr-acquisition streams the raw ECoG data of the configurd channels in chunks of the configured size at the configured sampling rate and gain"],
                ["3. Verify ECoG latency", "3. The computed latency based on the source time and the publish time is below 50 ms on the target platforms defined in the SWAD"],
                ["4. Simulate loss of raw ECoG data from connected implant", 
                    "4. Obr-acquisition reports a fault after the configured timeout (default 15 s), system manager logs phase Error and corresponding audio, obr-acquisition disconnects its devices and searches for them again, system manager logs phase Connecting"],
                ["5. Verify acquisition waits the configured settle time after a start", "5. After system manager logging the sending of start-acquisition, obr-acquisition's delivery of the first chunk is delayed by the settle time TODO how do we check this timing difference though?"],
            ]
        } },
        { id: "TC-023", label: "TC-023", table: { 
            testName: "TODO",
            description: "TODO",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock-stim core, a mock controller, and no configuration file or tflite model", 
                    "1. System manager logs receipt of decoder fault and phase Error"], // DEC-06
                ["2. Launch the system with a mock-stim core, a mock controller, and the decoding model or configuration not being idenfitied for the user", "2. System refuses to start"], // SW-OBR-04
                ["3. Launch the system with a mock-stim core, a mock controller, with configuration file without class names, and a tflite model", 
                    "3. System manager logs phase Ready and the decoder publishes the values of every prediction in the class order of the model"],
                ["4. Launch the system with a mock-stim core, a mock controller, with configuration file with class names, and a tflite model", 
                    "4. System manager logs phase Ready and the decoder publishes the values of every prediction in the class order of the model and annouces the the class names in from  the config files in the header of the prediction stream"],
                // TODO this is literally just the requirement, do we need at least to inject weird (known) indices and segment (numbering) to check this?
                ["5. Verify prediction prediction labels", "5. The obr-decoder publishes with every prediction the segment and the index of the frame it was computed from"],
                ["6. Send stop_decoding to the obr-decoder", "6. The obr-deocder publishes one additional idle prediction, logged as forced, and does not publish further predictions"],
                ["7. Simulate obr-acquisition not sending data anymore", 
                    "7. Obr-decoder publishes one additional idle prediction, logged as forced, after not receiving input frames for the configured input deadline (default 250 ms) and does not publish further predictions"],
                ["8. Simulate obr-acquisition sending data again", "8. Obr-decoder publishes finite predictions in the valid range again"],
            ]
        } },
        { id: "TC-024", label: "TC-024", table: { 
            testName: "TODO",
            description: "TODO",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock-stim core, a mock controller, and mock acquisition", "1. System manager logs phase Ready"],
                ["2. Verify decoder latency", "2. The computed latency based on the inference time and the publish time is below 50 ms on the target platforms defined in the SWAD"],
                ["3. Simulate mock acquisition publishing an ECoG frame failing validitly limits defined in the SWDS", "3. Obr-decoder does not publish predictions based on this frame"],
                ["4. Simulate a break in the segment number or sample index of the ECoG", "4. Obr-decoder does not publish a prediction until the model was restarted and has run the warm-up frames defined in its configuration"],
                ["5. Simulate mock acquisition increasingly delaying the publishing of ECoG data", "5. The computed latency of each prediction based on the source time and the publish time is below 500 ms, else the decoder does not publish a prediction"],
            ]
        } },
    ] },
    { id: "node", label: "Node", fixed: true, items: [
        "obr-acquisition",
        "obr-decoder",
        "obr-gw-system-manager",
        "obr-pc-system-manager",
        "obr-archiver",
        "obr-absd-manager",
        "axon"
    ] },
    { id: "req", label: "L3", fixed: false, focus: true, items: [
        { id: "SW-ACQ-01", label: "SW-ACQ-01", text: "Device discovery (verification: test)\n\nThe obr acquisition shall scan for each configured terminal at least every 500 ms until it is connected, then search for each configured implant, connecting it by its configured RFID when the search has not found it within 5 s, and report each connection.\n\nRationale: The terminal and the implant can be absent or out of range at start, and acquisition has to find them without an operator." },
        { id: "SW-ACQ-02", label: "SW-ACQ-02", text: "Implant calibration (verification: test)\n\nWhen an implant connects, the obr acquisition shall upload the calibration file that matches its RFID, or connect it without calibration and report that no file matches.\n\nRationale: Each implant has its own calibration, and a missing file must not block acquisition." },
        { id: "SW-ACQ-03", label: "SW-ACQ-03", text: "Implant monitoring (verification: test)\n\nWhile an implant is connected, the obr acquisition shall report its supply voltage and current at least every 5 s and its temperature at least every 20 s, and raise an alert when the voltage is below 3.05 V.\n\nRationale: The overall system needs the power and the temperature of the implant to judge the link and the implant." },
        { id: "SW-ACQ-04", label: "SW-ACQ-04", text: "Antenna positioning (verification: test)\n\nOn request, while an implant is connected and acquisition is not running, the obr acquisition shall report the power consumption of each connected implant at least every 500 ms, and reject the request otherwise.\n\nRationale: The power consumption guides the placement of the antenna over the implant." },
        { id: "SW-ACQ-05", label: "SW-ACQ-05", text: "Link tests (verification: test)\n\nOn request, while an implant is connected and acquisition is not running, the obr acquisition shall run the throughput and latency tests and return their results, and reject the request otherwise.\n\nRationale: The tests qualify the radio link before acquisition starts." },
        { id: "SW-ACQ-06", label: "SW-ACQ-06", text: "Disconnection (verification: test)\n\nWhen a terminal or an implant disconnects, the obr acquisition shall stop acquisition or positioning, report the disconnection and search for the device again.\n\nRationale: A lost device must end the stream openly, so that no consumer takes missing data for ecog." },
        { id: "SW-ACQ-07", label: "SW-ACQ-07", text: "Implant connection retry (verification: test)\n\nThe obr acquisition shall retry an implant connection that fails with a transient RF error, up to 5 attempts in total.\n\nRationale: One lost radio exchange must not end the search for the implant." },
        { id: "SW-ACQ-08", label: "SW-ACQ-08", text: "Connection timeout (verification: TBD)\n\nThe obr acquisition shall report a fault when a configured terminal or implant is not connected within the configured connection timeout.\n\nRationale: TBD" },
        { id: "SW-ACQ-09", label: "SW-ACQ-09", text: "Data timeout (verification: TBD)\n\nWhile acquiring, when no raw ecog has arrived from a connected implant for the configured data timeout, 15 s by default, the obr acquisition shall report a fault, disconnect its devices and search for them again.\n\nRationale: A connected implant that sends nothing is never found again by a search that starts only on a disconnection." },
        { id: "SW-ACQ-10", label: "SW-ACQ-10", text: "Ecog acquisition (verification: test)\n\nWhile acquiring, the obr acquisition shall deliver the raw ecog of the configured channels in chunks of the configured size, at the configured sampling rate and gain.\n\nRationale: The decoder and the archiver need the device samples of the chosen channels at a known rate." },
        { id: "SW-ACQ-11", label: "SW-ACQ-11", text: "Chunk label (verification: test)\n\nThe obr acquisition shall label every chunk with its segment number and the index of its first sample, so that a consumer can trace each sample and see every gap as a break in the index.\n\nRationale: Consumers place every sample in device time and detect every loss from the label alone." },
        { id: "SW-ACQ-12", label: "SW-ACQ-12", text: "Stream header (verification: test)\n\nOnce an acquisition has started, and before its first chunk, the obr acquisition shall report a stream header with the channel names, the sampling rate and the samples per chunk.\n\nRationale: A consumer cannot read the chunks without their channels and their rate." },
        { id: "SW-ACQ-13", label: "SW-ACQ-13", text: "Acquisition control (verification: TBD)\n\nThe obr acquisition shall start acquisition on a start request made while every configured implant is connected and positioning is not running, stop it on a stop request, and reject a start request otherwise.\n\nRationale: TBD" },
        { id: "SW-ACQ-14", label: "SW-ACQ-14", text: "Settle time (verification: TBD)\n\nAfter a start request, the obr acquisition shall wait the configured settle time before it delivers the first chunk.\n\nRationale: TBD" },
        { id: "SW-ACQ-15", label: "SW-ACQ-15", text: "Ecog latency (verification: test)\n\nThe obr acquisition shall deliver each ecog chunk within 50 ms of its receipt from the device, on each target platform of the SWAD.\n\nRationale: Acquisition may take only a small share of the delay from ecog to prediction." },
        { id: "SW-ACQ-16", label: "SW-ACQ-16", text: "Settings (verification: test)\n\nThe obr acquisition shall check every setting when its settings are created and refuse to start with a value outside the allowed values of its SWDS.\n\nRationale: A wrong setting found at start costs less than one found during a session." },
        { id: "SW-ACQ-17", label: "SW-ACQ-17", text: "Device release (verification: TBD)\n\nWhen it is shut down, the obr acquisition shall stop acquisition and disconnect every implant and every terminal before it returns.\n\nRationale: TBD" },
        { id: "SW-ACQ-18", label: "SW-ACQ-18", text: "Recording (verification: test)\n\nWhen its settings enable recording, the obr acquisition shall record the acquired data in SMR and RAW formats.\n\nRationale: The raw recordings are the reference data of a desktop session." },

        { id: "SW-DEC-01", label: "SW-DEC-01", text: "Frames (verification: test)\n\nThe obr decoder shall keep the latest ecog in a circular buffer of up to 5000 samples and cut it into frames of the number of samples that the model takes as its input.\n\nRationale: The model takes frames of one fixed size, and the ecog arrives in chunks of another." },
        { id: "SW-DEC-02", label: "SW-DEC-02", text: "Prediction labels (verification: test)\n\nThe obr decoder shall publish with every prediction the segment and the index of the last sample of the frame it was computed from.\n\nRationale: Each prediction must be traceable to the ecog it was computed from." },
        { id: "SW-DEC-03", label: "SW-DEC-03", text: "Class names (verification: test)\n\nThe obr decoder shall publish the values of every prediction in the class order of the model, and announce the class names in the header of the predictions stream when the model configuration provides them.\n\nRationale: A consumer binds the prediction columns by name, so the names must come from the model that produced them." },
        { id: "SW-DEC-04", label: "SW-DEC-04", text: "Final idle (verification: test)\n\nWhen decoding stops, or when the obr decoder has decoded no frame for the configured input deadline, 250 ms by default, it shall publish one additional idle prediction, logged as forced, and no further prediction until it decodes a frame again.\n\nRationale: A consumer must see the end of decoding as an explicit idle, not as silence." },
        { id: "SW-DEC-05", label: "SW-DEC-05", text: "Inference (verification: test)\n\nThe obr decoder shall run each frame through the model and publish each prediction within 50 ms of its return from the model, on each target platform of the SWAD.\n\nRationale: The prediction is one share of the 250 ms from ecog to stimulation." },
        { id: "SW-DEC-06", label: "SW-DEC-06", text: "Model export (verification: test)\n\nAt start, the obr decoder shall load the tflite model and the configuration named at its launch, and refuse to start with an error when either does not load.\n\nRationale: The node runs a model that was trained and exported elsewhere; it trains and updates nothing." },
        { id: "SW-DEC-07", label: "SW-DEC-07", text: "Ecog content validity (verification: TBD)\n\nThe obr decoder shall not publish decoder predictions for a frame computed from ecog that fails the validity limits of the SWDS for non-finite, saturated and flat or disconnected samples.\n\nRationale: The continuity rules (SW-OBR-02) judge ticks only, so an epoch of substituted, saturated or flat data would still count as valid and drive stimulation (FM-OBR-047). Ecog that fails the limits is to stop decoding, and the final idle follows." },
        { id: "SW-DEC-08", label: "SW-DEC-08", text: "Discontinuity (verification: TBD)\n\nAfter a break in the segment number or the sample index of the ecog, the obr decoder shall publish no prediction until the model, restarted from a fresh state, has run the warm-up frames of its configuration.\n\nRationale: A prediction computed across a gap, or from a model state of before the gap, does not reflect the present ecog." },
        { id: "SW-DEC-09", label: "SW-DEC-09", text: "Prediction values (verification: TBD)\n\nThe obr decoder shall not publish a prediction that holds a value that is not finite or lies outside the defined valid range.\n\nRationale: The consumers of a prediction are built and tested for values in the valid range only." },
        { id: "SW-DEC-10", label: "SW-DEC-10", text: "Maximum prediction age (verification: TBD)\n\nThe obr decoder shall not publish a prediction more than 500 ms after the receipt of the ecog it was computed from.\n\nRationale: TBD" },

        { id: "SW-GSM-01", label: "SW-GSM-01", text: "Automatic start (verification: TBD)\n\nWithout a user command, the obr gateway system manager shall request antenna positioning once every configured implant is connected, and request the start of acquisition once the power consumption of each connected implant has had an average value of at least 25 mA for 5 s.\n\nRationale: TBD" },
        { id: "SW-GSM-02", label: "SW-GSM-02", text: "Start conditions (verification: test)\n\nThe obr gateway system manager shall send a command that starts stimulation to the NOS stimulation core only while every start condition of the start table in the SWDS holds.\n\nRationale: Stimulation must start only from a known, consented and complete set-up." },
        { id: "SW-GSM-03", label: "SW-GSM-03", text: "Countdown (verification: test)\n\nBefore it starts stimulation, the obr gateway system manager shall run a spoken countdown of 5 s that any press of the wearer button cancels.\n\nRationale: The countdown gives the wearer time to prepare or stop a start they did not intend." },
        { id: "SW-GSM-04", label: "SW-GSM-04", text: "Control setup (verification: test)\n\nBefore it enables control, the obr gateway system manager shall hold the device lease of the NOS stimulation core and set the configured NOS controller as its only exclusive controller.\n\nRationale: Only the system manager commands the device, and only one named controller drives the amplitudes." },
        { id: "SW-GSM-05", label: "SW-GSM-05", text: "Button actions per state (verification: test)\n\nThe obr gateway system manager shall act on each button action according to the current system state, as given in the button table of the SWDS, and send the resulting command within 250 ms.\n\nRationale: The wearer controls stimulation with one button, so each action must mean one thing in each state." },
        { id: "SW-GSM-06", label: "SW-GSM-06", text: "Button actions (verification: test)\n\nThe obr gateway system manager shall recognise each use of the wearer button as exactly one of three actions: a single press, a double press or a long press.\n\nRationale: One button carries every wearer command but power-off, so its three actions must never be confused." },
        { id: "SW-GSM-07", label: "SW-GSM-07", text: "Stop (verification: TBD)\n\nWhen the wearer button is pressed while the NOS stimulation core reports stimulation on, the obr gateway system manager shall request standby from the NOS stimulation core within 2 s of the press, without a device lease and without waiting for any other module.\n\nRationale: Whoever presses the button must see stimulation fall to the safe state in a known time (FM-OBR-025). The 16 s bound covers the NOS worst case of 15.5 s with a MUSE request in flight (NOS I27)." },
        { id: "SW-GSM-08", label: "SW-GSM-08", text: "System state (verification: test)\n\nThe obr gateway system manager shall derive exactly one gateway system state from the states reported by its modules and by the NOS stimulation core, by the first matching rule of the state table in the SWDS.\n\nRationale: One derived state tells the wearer and the operator what the gateway can do next." },
        { id: "SW-GSM-09", label: "SW-GSM-09", text: "Audio cues (verification: test)\n\nThe obr gateway system manager shall play the configured audio file for each state transition, alert, user-interaction step and error, within 500 ms of the event.\n\nRationale: The wearer follows the system by ear." },
        { id: "SW-GSM-10", label: "SW-GSM-10", text: "State and telemetry publication (verification: test)\n\nThe obr gateway system manager shall publish every change of the system state and, every 5 s, the CPU load, memory use, disk use, temperature and battery level of the gateway.\n\nRationale: The operator follows the state and the health of the gateway, which has no screen." },
        { id: "SW-GSM-11", label: "SW-GSM-11", text: "Battery voltage (verification: test)\n\nThe obr gateway system manager shall read the voltage of the connected battery at least every 5 s.\n\nRationale: The battery voltage is the only measure of how long the gateway can keep running." },
        { id: "SW-GSM-12", label: "SW-GSM-12", text: "Battery state of charge (verification: test)\n\nThe obr gateway system manager shall estimate the state of charge of the battery, in percent, from the measured voltage and the discharge curve of the fitted battery.\n\nRationale: The wearer and the operator act on a charge level, not on a voltage." },
        { id: "SW-GSM-13", label: "SW-GSM-13", text: "Audio output (verification: test)\n\nAt start, the obr gateway system manager shall open the audio output device of the gateway and play a startup sound within 30 s.\n\nRationale: Every announcement to the wearer depends on a working audio output." },
        { id: "SW-GSM-14", label: "SW-GSM-14", text: "Abnormal end indication (verification: TBD)\n\nWhen the previous session did not end through a shutdown, the obr gateway system manager shall announce the abnormal end at the next startup to the user.\n\nRationale: After a power or link loss the ARC-IM holds standby and the user decides whether to resume, so the user must be told that the previous session ended abnormally (SUR-24, UN-11)." },
        { id: "SW-GSM-15", label: "SW-GSM-15", text: "Decoder evaluation (verification: TBD)\n\nWhile the system state is DecoderEval, the obr gateway system manager shall play the configured audio file of a class each time the probability of that class in the decoder's prediction rises above 80 % for 3 consecutive samples.\n\nRationale: TBD" },
        { id: "SW-GSM-16", label: "SW-GSM-16", text: "Audio failure (verification: TBD)\n\nWhen the audio output does not open or a sound cannot play, the obr gateway system manager shall report an error and refuse to operate.\n\nRationale: TBD" },
        { id: "SW-GSM-17", label: "SW-GSM-17", text: "Recording fault (verification: TBD)\n\nWhen the obr archiver reports a fault or is lost, the obr gateway system manager shall keep the session running, announce to the user that the recording has stopped, and announce it again at the next startup.\n\nRationale: The loss of the recording must not end therapy, but the user must know that the session is not recorded." },
        { id: "SW-GSM-18", label: "SW-GSM-18", text: "Error state (verification: test)\n\nWhen an error condition of the error table of the SWDS holds, the obr gateway system manager shall enter the Error state and stay in it until the error has cleared or the system shuts down.\n\nRationale: A fault must stop the session from going on by itself, and only a person may decide that it goes on." },
        { id: "SW-GSM-19", label: "SW-GSM-19", text: "Standby on a fault (verification: test)\n\nWhen the obr gateway system manager detects a fault while the NOS stimulation core may be stimulating, it shall command the core to standby within 500 ms, without a device lease and without waiting for any other module.\n\nRationale: Standby is the safe state, and reaching it must never depend on a module that may itself have failed." },
        { id: "SW-GSM-20", label: "SW-GSM-20", text: "Safe state is Standby (verification: TBD)\n\nThe obr gateway system manager shall upload to the NOS stimulation core only activities that declare Standby as their safe state.\n\nRationale: Every automatic fallback ends in the declared safe state. For postural and gait support, dropping to zero stimulation is the more dangerous outcome, so the NOS default is not relied on (NOS SR-ENGINE-10, SR-NODE-15)." },
        { id: "SW-GSM-21", label: "SW-GSM-21", text: "No automatic resume (verification: TBD)\n\nAfter the NOS stimulation core has entered standby for any reason, including when it is already in standby at the startup of the obr, the obr gateway system manager shall send no command to begin stimulation modulation until the user commands.\n\nRationale: Stimulation must not resume when the cause clears (ecog, decoder or link back). NOS never resumes on its own (NOS SR-NODE-10), and the obr must not either. Enabling control and arming while stimulation is off stay permitted." },
        { id: "SW-GSM-22", label: "SW-GSM-22", text: "Standby not reached (verification: TBD)\n\nWhen the NOS stimulation core does not report standby within 1 s of a standby command, the obr gateway system manager shall repeat the command every 1 s, up to 5 times, and then play the alert cue and initiate a device shutdown.\n\nRationale: A single standby command can be lost or refused, and the user must learn when stimulation did not reach standby." },
        { id: "SW-GSM-23", label: "SW-GSM-23", text: "Low battery (verification: TBD)\n\nWhen the state of charge of the battery falls below 5 %, the obr gateway system manager shall announce it, command the NOS stimulation core to standby and start the shutdown of the gateway.\n\nRationale: A gateway that dies of an empty battery cuts the record and leaves stimulation unsupervised. An ordered shutdown does not." },
        { id: "SW-GSM-24", label: "SW-GSM-24", text: "Configuration check (verification: TBD)\n\nAt start, the obr gateway system manager shall validate every configuration value and load every configured audio file, and refuse to start when a check fails.\n\nRationale: TBD" },
        { id: "SW-GSM-25", label: "SW-GSM-25", text: "Shutdown (verification: test)\n\nOn a shutdown request, the obr gateway system manager shall command the NOS stimulation core to stop stimulation or to standby if stimulation is active, send shutdown to every other obr module, wait at most 30 s for each to exit, and then power off the gateway.\n\nRationale: A session must end with every module stopped before the power goes." },

        { id: "SW-PSM-01", label: "SW-PSM-01", text: "Notification forwarding (verification: test)\n\nThe obr desktop system manager shall forward each notification of its modules to GDP within 50 ms of its receipt, on each target platform of the SWAD.\n\nRationale: GDP follows the modules and the decoding only through what the manager forwards." },
        { id: "SW-PSM-02", label: "SW-PSM-02", text: "Operator server (verification: test)\n\nThe obr desktop system manager shall serve GDP on a TCP server with the operator protocol of the SWDS.\n\nRationale: GDP talks to obr through the protocol it already speaks, with one entry point." },
        { id: "SW-PSM-03", label: "SW-PSM-03", text: "Endpoint registration (verification: test)\n\nThe obr desktop system manager shall register a TCP client as a user endpoint on its request, and reject a registration that carries an invalid endpoint identifier.\n\nRationale: Only a registered endpoint can be addressed, so a wrong identifier is refused at once." },
        { id: "SW-PSM-04", label: "SW-PSM-04", text: "Message handling (verification: test)\n\nThe obr desktop system manager shall reply NACK to a message it cannot route, and log and discard a message it cannot parse.\n\nRationale: The sender of a lost message is told, and a broken message harms nothing." },
        { id: "SW-PSM-05", label: "SW-PSM-05", text: "Module states (verification: test)\n\nThe obr desktop system manager shall hold the latest state of each of its subprocesses and report them to GDP on a health status request.\n\nRationale: GDP shows the operator the state of each desktop module." },
        { id: "SW-PSM-06", label: "SW-PSM-06", text: "Critical errors (verification: test)\n\nThe obr desktop system manager shall broadcast each critical error to GDP within 5 s and reject every operational command from then on.\n\nRationale: The operator must learn of a critical error at once, and nothing may start on a faulty system." },
        { id: "SW-PSM-07", label: "SW-PSM-07", text: "Subprocesses (verification: test)\n\nThe obr desktop system manager shall launch each configured module as its subprocess.\n\nRationale: One manager owns the desktop processes, so a crash is never left unnoticed." },
        { id: "SW-PSM-08", label: "SW-PSM-08", text: "Crash recovery (verification: test)\n\nWhen a subprocess crashes, the obr desktop system manager shall notify GDP, log the exit code and restart the subprocess, up to 3 times, when the exit code is recoverable.\n\nRationale: A fault that a restart cures should not end the session, and one that it cannot cure should not loop." },
        { id: "SW-PSM-09", label: "SW-PSM-09", text: "Session directory (verification: test)\n\nAt launch, the obr desktop system manager shall create a session directory named YYYYMMDD_HHMMSS after the launch time in the configured output directory, and refuse to start when it cannot.\n\nRationale: Everything a session produces is kept in one place that its start time identifies." },
        { id: "SW-PSM-10", label: "SW-PSM-10", text: "Configuration check (verification: test)\n\nAt launch, the obr desktop system manager shall validate every configuration value and that its server port is free, and refuse to start when a check fails.\n\nRationale: A wrong setting found at launch costs less than one found during a session." },
        { id: "SW-PSM-11", label: "SW-PSM-11", text: "Operator shutdown (verification: test)\n\nWhen GDP requests a shutdown, the obr desktop system manager shall send shutdown to each desktop module, wait at most 30 s for each to exit, and then exit.\n\nRationale: The operator ends a session in one step, and no module is left running." },
        { id: "SW-PSM-12", label: "SW-PSM-12", text: "Logs and configuration copy (verification: test)\n\nThe obr desktop system manager shall write the logs of its subprocesses and a copy of the configuration in use into the session directory.\n\nRationale: The logs and the configuration of a session are reviewed together." },

        { id: "SW-ARC-01", label: "SW-ARC-01", text: "Time and sequence (verification: test)\n\nThe obr archiver shall record each message with the log time and publish time given by the caller, at a resolution of 1 ns, and for array messages their sequence number, source time and index labels.\n\nRationale: An offline reader rebuilds the continuity and the timing of a session from these fields alone." },
        { id: "SW-ARC-02", label: "SW-ARC-02", text: "Visible loss (verification: test)\n\nThe obr archiver shall make every message it does not record identifiable in the archive as a sequence gap, a reset or a dropped record.\n\nRationale: A hole in the record must never look like complete data." },
        { id: "SW-ARC-03", label: "SW-ARC-03", text: "Recording control (verification: test)\n\nThe obr archiver shall start and stop a recording on command and report, on request, whether it is recording, the session path, the bytes written, and the drops and gaps.\n\nRationale: The host must be able to start, stop and watch a recording." },
        { id: "SW-ARC-04", label: "SW-ARC-04", text: "Archiver faults (verification: test)\n\nOn a write error, or when free space falls below 512 MiB, the obr archiver shall end the session cleanly and report a fault that names the cause.\n\nRationale: Without a writable disk nothing is recorded, so a session must not appear to run." },
        { id: "SW-ARC-05", label: "SW-ARC-05", text: "Configuration check (verification: TBD)\n\nAt start, the obr archiver shall validate every configuration value and refuse to start when a check fails.\n\nRationale: TBD" },
        { id: "SW-ARC-06", label: "SW-ARC-06", text: "Free space at start (verification: TBD)\n\nThe obr archiver shall refuse to start a recording when the free space is below the configured start limit, 2 GiB by default, and report a fault that names the cause.\n\nRationale: A recording that starts on a nearly full disk stops minutes later. Refusing at the start tells the user before the session." },
        { id: "SW-ARC-07", label: "SW-ARC-07", text: "Recorded streams (verification: test)\n\nThe obr archiver shall record every registered stream for the whole session.\n\nRationale: The archive is the record of a session for offline analysis." },
        { id: "SW-ARC-08", label: "SW-ARC-08", text: "Sessions (verification: test)\n\nThe obr archiver shall write each session to its own directory, named by its UTC start time, below the configured root directory, together with the configuration record of the session.\n\nRationale: Each session stays self-contained and can be reviewed or moved alone." },
        { id: "SW-ARC-09", label: "SW-ARC-09", text: "Abnormal end (verification: TBD)\n\nThe obr archiver shall lose at most the last 5 s of recorded data when its process or the power ends abnormally, with all earlier data readable offline.\n\nRationale: A loss of power must cost seconds of the record, not the session." },

        { id: "SW-ABS-01", label: "SW-ABS-01", text: "ABSD process (verification: test)\n\nThe obr ABSD manager shall launch ABSD as an external executable on a start command, monitor the process while it runs, and terminate it on a stop command or at its own shutdown.\n\nRationale: ABSD is a separate program, so its whole life has to be driven from outside." },
        { id: "SW-ABS-02", label: "SW-ABS-02", text: "ABSD restart (verification: test)\n\nThe obr ABSD manager shall launch ABSD again by itself only when ABSD exits before its first prediction, and treat a later exit as final until the next start command.\n\nRationale: An exit before the first prediction is usually a launch problem that a new launch cures; a later exit can be the operator closing ABSD." },
        { id: "SW-ABS-03", label: "SW-ABS-03", text: "Classes and predictions (verification: test)\n\nThe obr ABSD manager shall publish the ordered class names of ABSD and then publish each prediction it receives from ABSD within 50 ms of its receipt, on each target platform of the SWAD.\n\nRationale: The operator software binds its controls to the class names and needs each prediction while it is fresh." },
        { id: "SW-ABS-04", label: "SW-ABS-04", text: "Cue and training commands (verification: test)\n\nWhile ABSD is connected, the obr ABSD manager shall relay the cue and training commands of the operator to ABSD, and reject them otherwise.\n\nRationale: Training runs inside ABSD, which can act on the commands of the operator only while it is connected." },
        { id: "SW-ABS-05", label: "SW-ABS-05", text: "Version and decoding state (verification: test)\n\nThe obr ABSD manager shall report the ABSD version and, on request, its decoding state with the scenario and the model path of the running decode.\n\nRationale: The record of a session names the decoder version and the model that produced it." },
        { id: "SW-ABS-06", label: "SW-ABS-06", text: "Launch parameters (verification: test)\n\nBefore it starts ABSD, the obr ABSD manager shall check the scenario, the model path, and the paths of the ABSD executable and its dependencies, refuse the start when a check fails, and launch ABSD with the launch parameters of the SWDS.\n\nRationale: A wrong launch parameter found before the start costs less than a decoder that fails during a session." },
        { id: "SW-ABS-07", label: "SW-ABS-07", text: "ABSD connection check (verification: test)\n\nWhile ABSD runs, the obr ABSD manager shall hold a connection to the TCP interface of ABSD and check it at least every 15 s.\n\nRationale: A hung ABSD keeps its process alive, so only the connection shows that it still works." },
        { id: "SW-ABS-08", label: "SW-ABS-08", text: "Ecog to ABSD (verification: TBD)\n\nWhen its settings enable it, the obr ABSD manager shall serve the raw ecog to ABSD through a FieldTrip buffer server and, when configured, write backup frames to it while the ecog has a gap of more than 1 s.\n\nRationale: ABSD, the external decoder, drops out when its input stream stops." },
        { id: "SW-ABS-09", label: "SW-ABS-09", text: "Stale predictions (verification: test)\n\nThe obr ABSD manager shall discard, without publishing it, every prediction whose age, counted from the timestamp that ABSD gives it, exceeds the configured maximum prediction age, 500 ms by default.\n\nRationale: A late prediction would steer the session from old brain activity." },

        { id: "SW-AXN-01", label: "SW-AXN-01", text: "Chunk numbering (verification: test)\n\nAxon shall assign each stream chunk a sequence number incremented by one from the previous chunk and deliver the chunk unchanged, so that a subscriber can detect every gap.\n\nRationale: A subscriber can only trust a stream whose losses it can see." },
        { id: "SW-AXN-02", label: "SW-AXN-02", text: "Source time (verification: test)\n\nAxon shall stamp every chunk with a source time from a monotonic clock at its publisher, and let a publisher give a derived chunk the source time of the chunk it was computed from.\n\nRationale: Every derived result must keep the time of the ecog it came from." },
        { id: "SW-AXN-03", label: "SW-AXN-03", text: "Streams and header (verification: test)\n\nAxon shall carry each data stream from its publisher to its subscribers and deliver, before the first chunk, a header with the channel names, the data type and the nominal rate.\n\nRationale: A subscriber binds the channels by name, so it needs the header before any data." },
        { id: "SW-AXN-04", label: "SW-AXN-04", text: "Delivery latency (verification: test)\n\nAxon shall deliver a chunk published on one host to a subscriber on the same host within 100 ms of the publish call.\n\nRationale: The transport may take only a small, bounded share of the delay from ecog to stimulation." },
        { id: "SW-AXN-05", label: "SW-AXN-05", text: "Exclusive lease (verification: test)\n\nOn request, Axon shall grant a named lease to at most one holder at a time and free it no later than its time to live after the last renewal by the holder.\n\nRationale: A single holder is what makes the device lease and the control lease safe." },
        { id: "SW-AXN-06", label: "SW-AXN-06", text: "Peer presence (verification: test)\n\nAxon shall report to each node every peer that joins the graph and every peer that leaves it, the leave within 5 s of the loss of the peer.\n\nRationale: The gateway system manager derives the system state from the modules that are present." },
        { id: "SW-AXN-07", label: "SW-AXN-07", text: "Notifications (verification: test)\n\nAxon shall deliver the notifications of a topic to each listener in the order they were published, and deliver the latest notification of a latched topic to a listener that joins later.\n\nRationale: A module that starts late must still learn the current state of the others." },
        { id: "SW-AXN-08", label: "SW-AXN-08", text: "Node status (verification: test)\n\nAxon shall answer a get_status request to any node within 1 s, with the status of the framework and the module state that the node supplies.\n\nRationale: Every node answers status the same way, whatever its module does." },
        { id: "SW-AXN-09", label: "SW-AXN-09", text: "Node lifecycle (verification: test)\n\nAxon shall run every node through the same four steps, configure, start, periodic tick and shutdown, and end the process with exit code 0 after a shutdown.\n\nRationale: Every module starts, runs and stops the same way, and a clean stop must not look like a crash." },
        { id: "SW-AXN-10", label: "SW-AXN-10", text: "Mesh nodes (verification: test)\n\nAxon shall run every module as a node on one brokerless peer-to-peer mesh.\n\nRationale: With no broker, no single process can take the whole system down." },
        { id: "SW-AXN-11", label: "SW-AXN-11", text: "Mesh connection (verification: test)\n\nAxon shall connect each node to the mesh at its start and try again, until it succeeds, whenever the connection is lost or cannot be made.\n\nRationale: A module that starts early or loses its peers must rejoin without an operator." },
        { id: "SW-AXN-12", label: "SW-AXN-12", text: "Requests (verification: test)\n\nAxon shall serve request and reply calls between nodes with typed payloads, and return to the caller, within its timeout plus 500 ms, a reply, a handler error or a timeout error.\n\nRationale: A caller must never be left waiting without an outcome." },
        { id: "SW-AXN-13", label: "SW-AXN-13", text: "Broadcast commands (verification: test)\n\nAxon shall deliver a broadcast command to every node that declared it and return to the sender the acknowledgement of each node.\n\nRationale: One command has to reach every module, and its sender must know which modules took it." },
        { id: "SW-AXN-14", label: "SW-AXN-14", text: "Graph admission (verification: test)\n\nAxon shall admit as peers only the nodes that join the graph named in its configuration.\n\nRationale: Only obr nodes may exchange data and commands with obr nodes." },
        { id: "SW-AXN-15", label: "SW-AXN-15", text: "Graph inspection (verification: test)\n\nAxon shall let an operator client on the loopback interface discover the nodes of the graph, subscribe to their notifications and call their RPCs.\n\nRationale: The operator inspects and commands every node through one client." }
    ] },
    { id: "parent", label: "L2", fixed: false, items: [
        { id: "SW-OBR-01", label: "SW-OBR-01", text: "Implant link (verification: TBD)\n\nThe obr shall connect to the terminal and the implant, report the link quality for positioning the antenna, publish the status of both devices, and connect again after a loss without an operator.\n\nRationale: Every function of obr depends on the radio link, which can drop at any time and must not need an operator to come back." },
        { id: "SW-OBR-02", label: "SW-OBR-02", text: "Ecog acquisition (verification: TBD)\n\nThe obr shall start and stop the acquisition of the raw ecog on request and shall label it so that every sample can be traced to its time of receipt and every gap is visible.\n\nRationale: Every consumer, the archive and the stale prediction guard need the ecog tick interval a prediction came from, to place it on the device timeline and to judge its continuity and age." },
        { id: "SW-OBR-03", label: "SW-OBR-03", text: "Decoding (verification: TBD)\n\nThe obr shall decode the raw ecog into predictions with a decoding model.\n\nRationale: TBD" },
        { id: "SW-OBR-04", label: "SW-OBR-04", text: "Model identity (verification: TBD)\n\nThe obr shall decode only with the decoding model and the configuration identified for the user.\n\nRationale: The loads and the commands carry no identity, so another wearer's model, a model with left and right swapped, or another wearer's mapper bundle or activity would pass every check and drive stimulation within the declared envelope (FM-OBR-045; NOS DFMEA 1012)." },
        { id: "SW-OBR-05", label: "SW-OBR-05", text: "Prediction age (verification: TBD)\n\nThe obr shall not publish a prediction that is more than 500 ms old.\n\nRationale: TBD" },
        { id: "SW-OBR-06", label: "SW-OBR-06", text: "User control (verification: TBD)\n\nThe obr shall act on the commands of its user, and shall stop a function on the user's command at any time.\n\nRationale: TBD" },
        { id: "SW-OBR-07", label: "SW-OBR-07", text: "State and faults (verification: TBD)\n\nThe obr shall tell its user the state of the system and each critical fault, and shall provide the predictions of the decoding model whether or not stimulation is active.\n\nRationale: TBD" },
        { id: "SW-OBR-08", label: "SW-OBR-08", text: "Safe state on a fault (verification: TBD)\n\nWhen the obr detects a fault, it shall bring the function it controls to its safe state and not resume it until its user acts.\n\nRationale: TBD" },
        { id: "SW-OBR-09", label: "SW-OBR-09", text: "System manager loss (verification: TBD)\n\nWhen the process of the obr gateway system manager ends or stops responding for 10 s while the NOS stimulation core may be stimulating, the obr shall command the core to standby within 5 s, without the system manager.\n\nRationale: The system manager handles the button and every fault, so its own loss must still end in the safe state." },
        { id: "SW-OBR-10", label: "SW-OBR-10", text: "Module processes and contract (verification: TBD)\n\nEach obr module shall run as its own operating-system process and obr node, monitored by a system manager, and shall report its state and answer its commands as defined in the module contract of the SWDS.\n\nRationale: Bounds a fault to one module and leaves recovery to the OS alone (SW-OBR-10); a shutdown command is a request, not process control." },
        { id: "SW-OBR-11", label: "SW-OBR-11", text: "Faults and configuration (verification: TBD)\n\nWhen an obr node detects a fault listed for it in its SWDS as unrecoverable, it shall enter the state ERROR, publish within 1 s a state_change notification whose reason names the fault, and exit with a non-zero code within 1 s of that notification; an obr node shall refuse to start with an invalid configuration.\n\nRationale: A visible ERROR lets the system manager enter Error (SW-GSM-18) and make stimulation safe. The exit lets the OS restart the unit (SW-OBR-10), or keep it down when a restart cannot clear the fault." },
        { id: "SW-OBR-12", label: "SW-OBR-12", text: "Shutdown (verification: TBD)\n\nWhen an obr node receives a shutdown command, it shall end its tasks and exit within 30 s, else obr shall terminate the node if it has not exited by then.\n\nRationale: The system manager waits a bounded time per node before it powers off (SW-GSM-25), and exit 0 tells the OS not to restart the unit (SW-OBR-10)." },
        { id: "SW-OBR-13", label: "SW-OBR-13", text: "Session record (verification: TBD)\n\nThe obr shall record each session for offline analysis.\n\nRationale: Clinical and research use needs a complete and traceable record of what the system saw and did." },
        { id: "SW-OBR-14", label: "SW-OBR-14", text: "Gateway and desktop configurations (verification: TBD)\n\nThe obr shall run in a gateway configuration, which decodes the ecog and drives stimulation through NOS on the gateway, and in a desktop configuration, which acquires the ecog for ABSD and serves GDP on a laptop, with the same acquisition module in both.\n\nRationale: obr serves two set-ups: closed-loop therapy on the gateway and decoder work with ABSD and GDP on a laptop, as bci-link did." },
        { id: "SW-OBR-15", label: "SW-OBR-15", text: "Single deployable package (verification: TBD)\n\nThe obr shall be delivered as a single installable package that contains each obr module with its run-time dependencies and installs on the operating system named in the SWAD.\n\nRationale: Tests must exercise the delivered artefact, and axon refuses a peer of another wire version, so a mixed installation would silently lose a module." },
        { id: "SW-OBR-16", label: "SW-OBR-16", text: "Network isolation (verification: TBD)\n\nEvery obr node shall join only the axon graph named by the configuration, and on the gateway the obr shall acquire, decode and manage the NOS stimulation modules with no network interface other than loopback.\n\nRationale: Several systems share a network and axon has no authentication, so isolation by graph name is the separation the obr can state." }
    ] }
  ],

  // ============================================================= LINKS
  links: [
    // existing connection (not part of the requirement structure)
    // testcase / unit test -> execution medium
    { from: "TC-001", to: "med-radxa" },
    { from: "TC-002a", to: "med-docker" },
    { from: "TC-002b", to: "med-radxa" }, // TODO decide between A and B. B on the radxa as OBR level
    { from: "TC-003", to: "med-radxa" },
    { from: "TC-003", to: "med-unit" },
    { from: "TC-004", to: "med-radxa" },
    { from: "TC-004", to: "med-unit" },
    { from: "TC-005", to: "med-docker" },
    { from: "TC-005", to: "med-unit" },
    { from: "TC-006a", to: "med-docker" },
    { from: "TC-006b", to: "med-radxa" },
    { from: "TC-006a", to: "med-unit" }, // TODO
    { from: "TC-006b", to: "med-unit" }, // TODO
    { from: "TC-007", to: "med-unit" }, 
    { from: "TC-007", to: "med-radxa" },
    { from: "TC-008", to: "med-unit" }, 
    { from: "TC-008", to: "med-docker" },
    { from: "TC-009", to: "med-unit" }, 
    { from: "TC-009", to: "med-radxa" },
    { from: "TC-010", to: "med-unit" }, 
    { from: "TC-010", to: "med-docker" },
    { from: "TC-011", to: "med-pps" },
    { from: "TC-011", to: "med-radxa" },
    { from: "TC-011", to: "med-unit" }, // like a test asserting we log every second or sth
    { from: "TC-012", to: "med-docker" },
    { from: "TC-012", to: "med-unit" },
    { from: "TC-013", to: "med-unit" },
    { from: "TC-013", to: "med-radxa" }, // docker can't reach sink nicely
    { from: "TC-014", to: "med-unit" },
    { from: "TC-014", to: "med-docker" },
    { from: "TC-015", to: "med-unit" },
    { from: "TC-015", to: "med-docker" }, 
    { from: "TC-016", to: "med-unit" },
    { from: "TC-016", to: "med-radxa" }, // timing tested -> ideally use the exact device haha
    { from: "TC-017", to: "med-docker" }, // could do on radxa but docker should be fine
    { from: "TC-017", to: "med-unit" },
    { from: "TC-018", to: "med-radxa" }, // because of 100 ms timing requirement 
    { from: "TC-018", to: "med-unit" },
    { from: "TC-019", to: "med-docker" },
    { from: "TC-019", to: "med-unit" },
    { from: "TC-020", to: "med-docker" }, // not sure docker is enough or can simulate all that we test TODO
    { from: "TC-020", to: "med-unit" },
    { from: "TC-021", to: "med-docker" }, // TODO make sure this runs in docker
    { from: "TC-021", to: "med-unit" },
    { from: "TC-022", to: "med-radxa" }, // has to be radxa for SW-ACQ-15
    { from: "TC-022", to: "med-pc-sm-platform" }, // and/or this for SW-ACQ-15
    { from: "TC-022", to: "med-unit" },
    { from: "TC-023", to: "med-unit" },
    { from: "TC-023", to: "med-docker" }, 
    { from: "TC-024", to: "med-unit" },
    { from: "TC-024", to: "med-radxa" }, // SW-DEC-05
    { from: "TC-024", to: "med-pc-sm-platform" }, // SW-DEC-05

    // node -> low-level requirement
    { from: "obr-acquisition", to: "SW-ACQ-01" }, { from: "obr-acquisition", to: "SW-ACQ-02" },
    { from: "obr-acquisition", to: "SW-ACQ-03" }, { from: "obr-acquisition", to: "SW-ACQ-04" },
    { from: "obr-acquisition", to: "SW-ACQ-05" }, { from: "obr-acquisition", to: "SW-ACQ-06" },
    { from: "obr-acquisition", to: "SW-ACQ-07" }, { from: "obr-acquisition", to: "SW-ACQ-08" },
    { from: "obr-acquisition", to: "SW-ACQ-09" }, { from: "obr-acquisition", to: "SW-ACQ-10" },
    { from: "obr-acquisition", to: "SW-ACQ-11" }, { from: "obr-acquisition", to: "SW-ACQ-12" },
    { from: "obr-acquisition", to: "SW-ACQ-13" }, { from: "obr-acquisition", to: "SW-ACQ-14" },
    { from: "obr-acquisition", to: "SW-ACQ-15" }, { from: "obr-acquisition", to: "SW-ACQ-16" },
    { from: "obr-acquisition", to: "SW-ACQ-17" }, { from: "obr-acquisition", to: "SW-ACQ-18" },

    { from: "obr-decoder", to: "SW-DEC-01" }, { from: "obr-decoder", to: "SW-DEC-02" },
    { from: "obr-decoder", to: "SW-DEC-03" }, { from: "obr-decoder", to: "SW-DEC-04" },
    { from: "obr-decoder", to: "SW-DEC-05" }, { from: "obr-decoder", to: "SW-DEC-06" },
    { from: "obr-decoder", to: "SW-DEC-07" }, { from: "obr-decoder", to: "SW-DEC-08" },
    { from: "obr-decoder", to: "SW-DEC-09" }, { from: "obr-decoder", to: "SW-DEC-10" },

    { from: "obr-gw-system-manager", to: "SW-GSM-01" }, { from: "obr-gw-system-manager", to: "SW-GSM-02" },
    { from: "obr-gw-system-manager", to: "SW-GSM-03" }, { from: "obr-gw-system-manager", to: "SW-GSM-04" },
    { from: "obr-gw-system-manager", to: "SW-GSM-05" }, { from: "obr-gw-system-manager", to: "SW-GSM-06" },
    { from: "obr-gw-system-manager", to: "SW-GSM-07" }, { from: "obr-gw-system-manager", to: "SW-GSM-08" },
    { from: "obr-gw-system-manager", to: "SW-GSM-09" }, { from: "obr-gw-system-manager", to: "SW-GSM-10" },
    { from: "obr-gw-system-manager", to: "SW-GSM-11" }, { from: "obr-gw-system-manager", to: "SW-GSM-12" },
    { from: "obr-gw-system-manager", to: "SW-GSM-13" }, { from: "obr-gw-system-manager", to: "SW-GSM-14" },
    { from: "obr-gw-system-manager", to: "SW-GSM-15" }, { from: "obr-gw-system-manager", to: "SW-GSM-16" },
    { from: "obr-gw-system-manager", to: "SW-GSM-17" }, { from: "obr-gw-system-manager", to: "SW-GSM-18" },
    { from: "obr-gw-system-manager", to: "SW-GSM-19" }, { from: "obr-gw-system-manager", to: "SW-GSM-20" },
    { from: "obr-gw-system-manager", to: "SW-GSM-21" }, { from: "obr-gw-system-manager", to: "SW-GSM-22" },
    { from: "obr-gw-system-manager", to: "SW-GSM-23" }, { from: "obr-gw-system-manager", to: "SW-GSM-24" },
    { from: "obr-gw-system-manager", to: "SW-GSM-25" },

    { from: "obr-pc-system-manager", to: "SW-PSM-01" }, { from: "obr-pc-system-manager", to: "SW-PSM-02" },
    { from: "obr-pc-system-manager", to: "SW-PSM-03" }, { from: "obr-pc-system-manager", to: "SW-PSM-04" },
    { from: "obr-pc-system-manager", to: "SW-PSM-05" }, { from: "obr-pc-system-manager", to: "SW-PSM-06" },
    { from: "obr-pc-system-manager", to: "SW-PSM-07" }, { from: "obr-pc-system-manager", to: "SW-PSM-08" },
    { from: "obr-pc-system-manager", to: "SW-PSM-09" }, { from: "obr-pc-system-manager", to: "SW-PSM-10" },
    { from: "obr-pc-system-manager", to: "SW-PSM-11" }, { from: "obr-pc-system-manager", to: "SW-PSM-12" },

    { from: "obr-archiver", to: "SW-ARC-01" }, { from: "obr-archiver", to: "SW-ARC-02" },
    { from: "obr-archiver", to: "SW-ARC-03" }, { from: "obr-archiver", to: "SW-ARC-04" },
    { from: "obr-archiver", to: "SW-ARC-05" }, { from: "obr-archiver", to: "SW-ARC-06" },
    { from: "obr-archiver", to: "SW-ARC-07" }, { from: "obr-archiver", to: "SW-ARC-08" },
    { from: "obr-archiver", to: "SW-ARC-09" },

    { from: "obr-absd-manager", to: "SW-ABS-01" }, { from: "obr-absd-manager", to: "SW-ABS-02" },
    { from: "obr-absd-manager", to: "SW-ABS-03" }, { from: "obr-absd-manager", to: "SW-ABS-04" },
    { from: "obr-absd-manager", to: "SW-ABS-05" }, { from: "obr-absd-manager", to: "SW-ABS-06" },
    { from: "obr-absd-manager", to: "SW-ABS-07" }, { from: "obr-absd-manager", to: "SW-ABS-08" },
    { from: "obr-absd-manager", to: "SW-ABS-09" },

    { from: "axon", to: "SW-AXN-01" }, { from: "axon", to: "SW-AXN-02" },
    { from: "axon", to: "SW-AXN-03" }, { from: "axon", to: "SW-AXN-04" },
    { from: "axon", to: "SW-AXN-05" }, { from: "axon", to: "SW-AXN-06" },
    { from: "axon", to: "SW-AXN-07" }, { from: "axon", to: "SW-AXN-08" },
    { from: "axon", to: "SW-AXN-09" }, { from: "axon", to: "SW-AXN-10" },
    { from: "axon", to: "SW-AXN-11" }, { from: "axon", to: "SW-AXN-12" },
    { from: "axon", to: "SW-AXN-13" }, { from: "axon", to: "SW-AXN-14" },
    { from: "axon", to: "SW-AXN-15" },

    // low-level requirement -> high-level requirement (Parent column)
    { from: "SW-ACQ-01", to: "SW-OBR-01" }, { from: "SW-ACQ-02", to: "SW-OBR-01" },
    { from: "SW-ACQ-03", to: "SW-OBR-01" }, { from: "SW-ACQ-04", to: "SW-OBR-01" },
    { from: "SW-ACQ-05", to: "SW-OBR-01" }, { from: "SW-ACQ-06", to: "SW-OBR-01" },
    { from: "SW-ACQ-07", to: "SW-OBR-01" }, { from: "SW-ACQ-08", to: "SW-OBR-01" },
    { from: "SW-ACQ-09", to: "SW-OBR-01" }, { from: "SW-ACQ-10", to: "SW-OBR-02" },
    { from: "SW-ACQ-11", to: "SW-OBR-02" }, { from: "SW-ACQ-12", to: "SW-OBR-02" },
    { from: "SW-ACQ-13", to: "SW-OBR-02" }, { from: "SW-ACQ-14", to: "SW-OBR-02" },
    { from: "SW-ACQ-15", to: "SW-OBR-05" }, { from: "SW-ACQ-16", to: "SW-OBR-11" },
    { from: "SW-ACQ-17", to: "SW-OBR-12" }, { from: "SW-ACQ-18", to: "SW-OBR-13" },

    { from: "SW-DEC-01", to: "SW-OBR-02" }, { from: "SW-DEC-02", to: "SW-OBR-02" },
    { from: "SW-DEC-03", to: "SW-OBR-03" }, { from: "SW-DEC-04", to: "SW-OBR-03" },
    { from: "SW-DEC-05", to: "SW-OBR-03" }, { from: "SW-DEC-05", to: "SW-OBR-05" },
    { from: "SW-DEC-06", to: "SW-OBR-03" }, { from: "SW-DEC-06", to: "SW-OBR-04" },
    { from: "SW-DEC-06", to: "SW-OBR-11" }, { from: "SW-DEC-07", to: "SW-OBR-03" },
    { from: "SW-DEC-08", to: "SW-OBR-03" }, { from: "SW-DEC-09", to: "SW-OBR-03" },
    { from: "SW-DEC-10", to: "SW-OBR-05" },

    { from: "SW-GSM-01", to: "SW-OBR-02" }, { from: "SW-GSM-02", to: "SW-OBR-06" },
    { from: "SW-GSM-02", to: "SW-OBR-04" }, { from: "SW-GSM-03", to: "SW-OBR-06" },
    { from: "SW-GSM-04", to: "SW-OBR-06" }, { from: "SW-GSM-05", to: "SW-OBR-06" },
    { from: "SW-GSM-06", to: "SW-OBR-06" }, { from: "SW-GSM-07", to: "SW-OBR-06" },
    { from: "SW-GSM-08", to: "SW-OBR-07" }, { from: "SW-GSM-09", to: "SW-OBR-07" },
    { from: "SW-GSM-10", to: "SW-OBR-07" }, { from: "SW-GSM-11", to: "SW-OBR-07" },
    { from: "SW-GSM-12", to: "SW-OBR-07" }, { from: "SW-GSM-13", to: "SW-OBR-07" },
    { from: "SW-GSM-14", to: "SW-OBR-07" }, { from: "SW-GSM-15", to: "SW-OBR-07" },
    { from: "SW-GSM-16", to: "SW-OBR-07" }, { from: "SW-GSM-17", to: "SW-OBR-07" },
    { from: "SW-GSM-18", to: "SW-OBR-08" }, { from: "SW-GSM-18", to: "SW-OBR-10" },
    { from: "SW-GSM-19", to: "SW-OBR-08" }, { from: "SW-GSM-20", to: "SW-OBR-08" },
    { from: "SW-GSM-21", to: "SW-OBR-08" }, { from: "SW-GSM-22", to: "SW-OBR-08" },
    { from: "SW-GSM-23", to: "SW-OBR-08" }, { from: "SW-GSM-24", to: "SW-OBR-11" },
    { from: "SW-GSM-25", to: "SW-OBR-12" },

    { from: "SW-PSM-01", to: "SW-OBR-07" }, { from: "SW-PSM-01", to: "SW-OBR-05" },
    { from: "SW-PSM-02", to: "SW-OBR-06" }, { from: "SW-PSM-03", to: "SW-OBR-06" },
    { from: "SW-PSM-04", to: "SW-OBR-06" }, { from: "SW-PSM-05", to: "SW-OBR-07" },
    { from: "SW-PSM-06", to: "SW-OBR-07" }, { from: "SW-PSM-06", to: "SW-OBR-08" },
    { from: "SW-PSM-07", to: "SW-OBR-10" }, { from: "SW-PSM-08", to: "SW-OBR-10" },
    { from: "SW-PSM-09", to: "SW-OBR-13" }, { from: "SW-PSM-09", to: "SW-OBR-11" },
    { from: "SW-PSM-10", to: "SW-OBR-11" }, { from: "SW-PSM-11", to: "SW-OBR-12" },
    { from: "SW-PSM-12", to: "SW-OBR-13" },

    { from: "SW-ARC-01", to: "SW-OBR-02" }, { from: "SW-ARC-02", to: "SW-OBR-02" },
    { from: "SW-ARC-03", to: "SW-OBR-10" }, { from: "SW-ARC-04", to: "SW-OBR-11" },
    { from: "SW-ARC-05", to: "SW-OBR-11" }, { from: "SW-ARC-06", to: "SW-OBR-11" },
    { from: "SW-ARC-07", to: "SW-OBR-13" }, { from: "SW-ARC-08", to: "SW-OBR-13" },
    { from: "SW-ARC-09", to: "SW-OBR-13" },

    { from: "SW-ABS-01", to: "SW-OBR-03" }, { from: "SW-ABS-02", to: "SW-OBR-03" },
    { from: "SW-ABS-03", to: "SW-OBR-03" }, { from: "SW-ABS-03", to: "SW-OBR-05" },
    { from: "SW-ABS-04", to: "SW-OBR-03" }, { from: "SW-ABS-05", to: "SW-OBR-03" },
    { from: "SW-ABS-06", to: "SW-OBR-03" }, { from: "SW-ABS-06", to: "SW-OBR-11" },
    { from: "SW-ABS-07", to: "SW-OBR-03" }, { from: "SW-ABS-08", to: "SW-OBR-03" },
    { from: "SW-ABS-09", to: "SW-OBR-05" },

    { from: "SW-AXN-01", to: "SW-OBR-02" }, { from: "SW-AXN-02", to: "SW-OBR-02" },
    { from: "SW-AXN-03", to: "SW-OBR-03" }, { from: "SW-AXN-03", to: "SW-OBR-05" },
    { from: "SW-AXN-04", to: "SW-OBR-05" }, { from: "SW-AXN-05", to: "SW-OBR-06" },
    { from: "SW-AXN-06", to: "SW-OBR-07" }, { from: "SW-AXN-06", to: "SW-OBR-08" },
    { from: "SW-AXN-07", to: "SW-OBR-10" }, { from: "SW-AXN-08", to: "SW-OBR-10" },
    { from: "SW-AXN-09", to: "SW-OBR-10" }, { from: "SW-AXN-09", to: "SW-OBR-12" },
    { from: "SW-AXN-10", to: "SW-OBR-10" }, { from: "SW-AXN-11", to: "SW-OBR-10" },
    { from: "SW-AXN-12", to: "SW-OBR-10" }, { from: "SW-AXN-13", to: "SW-OBR-12" },
    { from: "SW-AXN-14", to: "SW-OBR-16" }, { from: "SW-AXN-15", to: "SW-OBR-16" },

    // tests to unit tests 
    { from: "test-001", to: "med-unit"},
    { from: "test-002", to: "med-unit"},
    { from: "test-003", to: "med-unit"},
    { from: "test-004", to: "med-unit"},
    { from: "test-005", to: "med-unit"},
   


    // TC to high level requirements (verify: full | partial)
    // TODO what is partly, what is enough?
    { from: "TC-001", to: "SW-OBR-09", verify: "full" }, // tests SM being gone
    { from: "TC-001", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-001", to: "SW-GSM-06", verify: "partial" }, // tests the right button press we inject is recognized


    { from: "TC-001", to: "SW-OBR-08", verify: "partial" }, // tests safe state on fault
    { from: "TC-001", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    // TC to low level requirements (via L3 column; crosses node column)
    { from: "TC-001", to: "SW-GSM-01", verify: "partial" }, // tests automatic start as well; obr-2 is a parent so GSM-01 partly verifies OBR-02 probably? TODO
    { from: "TC-001", to: "SW-GSM-05", verify: "partial" }, // the long press is verified; neither Command sent within 250 ms nor all states done (all states -> unit tests I guess) 
    // TODO could verify for countdown, too (SW-GSM-03)
    { from: "TC-001", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test


    // can probably link many more SW-ACQ
    { from: "TC-002a", to: "SW-GSM-01", verify: "full" }, // tests 
    { from: "TC-002a", to: "SW-OBR-01", verify: "partial" }, // connect again after a loss not verified 
    { from: "TC-002a", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-002a", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-002a", to: "SW-ACQ-13", verify: "partial" }, //  indirectly and only partly tests all ifs of when acq. goes into active or not
    { from: "TC-002a", to: "SW-ACQ-04", verify: "partial" }, //  very partial


    // TODO decide between A and B
    { from: "TC-002b", to: "SW-GSM-01", verify: "full" }, // tests 
    { from: "TC-002b", to: "SW-OBR-01", verify: "full" }, // make it fail and check for reconnect
    { from: "TC-002b", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-002b", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-002b", to: "SW-ACQ-13", verify: "partial" }, // indirectly and only partly tests all ifs of when acq. goes into active or not
    { from: "TC-002b", to: "SW-ACQ-04", verify: "partial" }, //  very partial


    { from: "TC-003", to: "SW-GSM-23", verify: "full" },
    { from: "TC-003", to: "SW-GSM-25", verify: "partly" }, // will shutdown
    { from: "TC-003", to: "SW-OBR-12", verify: "partly" }, // will shutdown
    { from: "TC-003", to: "SW-GSM-11", verify: "full" }, // design test to verify read every 5 s
    { from: "TC-003", to: "SW-GSM-10", verify: "full" }, // use telemetry for gsm-11 so this is partly done
    { from: "TC-003", to: "SW-GSM-12", verify: "full" }, // design test to inject fake voltage values
    { from: "TC-003", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test


    { from: "TC-003", to: "test-001"},
    { from: "TC-003", to: "test-002"},

    { from: "TC-004", to: "SW-OBR-12", verify: "full" }, // tests shutdown TODO assuming unit tests make this test full
    { from: "TC-004", to: "SW-GSM-25", verify: "full" }, // tests shutdown TODO assuming unit tests make this test full
    { from: "TC-004", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    { from: "TC-004", to: "SW-GSM-05", verify: "partial" }, // the long press is verified; neither Command sent within 250 ms nor all states done (all states -> unit tests I guess) 
    { from: "TC-004", to: "SW-GSM-06", verify: "partial" }, // tests the right button press we inject is recognized
    { from: "TC-004", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-004", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-004", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test TODO maybe do a full union of unit tests, too as a TC w/ only unit tests

    { from: "TC-004", to: "test-003"},
    { from: "TC-004", to: "test-004"},

    { from: "TC-005", to: "SW-GSM-24", verify: "full" }, // tests invalid config files are refused
    { from: "TC-005", to: "SW-OBR-11", verify: "partial" }, // tests invalid config files are refused
    { from: "TC-005", to: "SW-GSM-20", verify: "full" }, // tests invalid safe state is refused
    { from: "TC-005", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-005", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test

    // { from: "test-005", to: "SW-GSM-20", verify: "full" }, // TODO maybe do when a single unit test is maps directly to a requirement
    { from: "TC-005", to: "test-005"}, // TODO need to add more tests

    
    // a is docker
    { from: "TC-006a", to: "SW-GSM-03", verify: "full" }, // tests countdown handling
    { from: "TC-006a", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes (Countdown audio, cancel cue and Ready audio checked)
    { from: "TC-006a", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-006a", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-006a", to: "SW-GSM-05", verify: "partial" }, // test long press to go to active and all buttons in countdown to abort it; neither Command sent within 250 ms nor all states done (all states -> unit tests I guess) 
    { from: "TC-006a", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test


    // b is radxa. TODO decide between the two
    { from: "TC-006b", to: "SW-GSM-03", verify: "full" }, // tests countdown handling
    { from: "TC-006b", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes (Countdown audio, cancel cue and Ready audio checked)
    { from: "TC-006b", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system

    { from: "TC-006b", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-006b", to: "SW-GSM-06", verify: "partial" }, // tests the right button press we inject is recognized --> only TC-006b
    { from: "TC-006b", to: "SW-GSM-05", verify: "partial" }, // test long press to go to active and all buttons in countdown to abort it; neither Command sent within 250 ms nor all states done (all states -> unit tests I guess) 
    { from: "TC-006b", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test


    { from: "TC-007", to: "SW-GSM-05", verify: "partial" }, // verify the 250 ms. Not sure this has to be an extra test or in how many scenarios we have to show this
    // GSM-05 the state-to-button-action could very well be complemented by like 200 unit tests
    { from: "TC-007", to: "SW-GSM-06", verify: "partial" }, // unit tests for sure, maybe real stuff, too for GSM-05
    { from: "TC-007", to: "SW-GSM-09", verify: "partial" }, // definitely ignored sound
    { from: "TC-007", to: "SW-GSM-07", verify: "fully" }, // stop
    // TODO can we do sth about decoderEval? e.g., evalute for audios being played? then we can for sure do this:
    { from: "TC-007", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system

    { from: "TC-007", to: "SW-GSM-21", verify: "partial" }, // no automatic resume after user commanded standby
    { from: "TC-007", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-007", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-007", to: "SW-GSM-15", verify: "full" }, // decodereval


    { from: "TC-008", to: "SW-GSM-02", verify: "full" }, // 
    { from: "TC-008", to: "SW-GSM-04", verify: "full" }, // 
    { from: "TC-008", to: "SW-GSM-05", verify: "partial" }, // still has to detect in ready long is -> countdown
    { from: "TC-008", to: "SW-GSM-06", verify: "partial" }, // we can inject fake register values so this should be partly tested too
    { from: "TC-008", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-008", to: "SW-GSM-09", verify: "partial" }, // notsent sound 
    { from: "TC-008", to: "SW-GSM-07", verify: "partly" }, // stop
    { from: "TC-008", to: "SW-GSM-21", verify: "partial" }, // do countdown from standby
    { from: "TC-008", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test

    { from: "TC-009", to: "SW-GSM-17", verify: "full" }, // recording fault announcemnt and next startup
    { from: "TC-009", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    { from: "TC-009", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system
    { from: "TC-009", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-009", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-009", to: "SW-ARC-04", verify: "full" }, // tests less than 512 MiB --> fault

    { from: "TC-010", to: "SW-ARC-05", verify: "full" }, // tests arc configs
    { from: "TC-010", to: "SW-ARC-06", verify: "full" }, // tests arc free space handling
    { from: "TC-010", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-010", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system (error here)
    { from: "TC-010", to: "SW-GSM-09", verify: "partial" }, // test some configured sound plays as intended

    { from: "TC-011", to: "SW-GSM-14", verify: "full" }, // probably tests it completely already as we'd just write one bit/file for correct shutdown which would be missing here
    { from: "TC-011", to: "SW-ARC-09", verify: "full" }, // we cut power and assess how much data we lost 
    { from: "TC-011", to: "SW-OBR-13", verify: "partial" }, // we check whether sth was recorded. not fully covered as not detailled checks
    { from: "TC-011", to: "SW-GSM-09", verify: "partial" }, // we play an audio that we require, namely abnormal shutdown at next startup

    { from: "TC-012", to: "SW-GSM-19", verify: "full" }, // only one case tested but combined with unit tests...need to know how many we need to call this full
    { from: "TC-012", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-012", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system (only assess one error and standby sound here...)
    { from: "TC-012", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    { from: "TC-012", to: "SW-GSM-05", verify: "partial" }, // button logic per state 
    { from: "TC-012", to: "SW-GSM-18", verify: "partial" }, // we do enter the error state, TODO check whether it's part of SWDS; TODO check which other TCs already cover errors
    { from: "TC-012", to: "SW-GSM-21", verify: "partial" }, // make sure once entered standby we don't leave it
    { from: "TC-012", to: "SW-OBR-08", verify: "partial" }, // safe state on a fault


    { from: "TC-013", to: "SW-GSM-16", verify: "full" }, // audio failure
    { from: "TC-013", to: "SW-GSM-18", verify: "partial" }, // we do enter the error state
    { from: "TC-013", to: "SW-GSM-19", verify: "partial" }, // enter standby upon error
    { from: "TC-012", to: "SW-GSM-21", verify: "partial" }, // make sure once entered standby we don't leave it
    { from: "TC-013", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-013", to: "SW-GSM-05", verify: "partial" }, // button logic per state 
    { from: "TC-013", to: "SW-OBR-08", verify: "partial" }, // safe state on a fault

    { from: "TC-014", to: "SW-GSM-22", verify: "full" }, // standby not reachable
    { from: "TC-014", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test
    { from: "TC-014", to: "SW-OBR-07", verify: "partial" }, // test obr tells user state of system (only assess one error and standby sound here...)
    { from: "TC-014", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    { from: "TC-014", to: "SW-GSM-05", verify: "partial" }, // button logic per state 
    { from: "TC-014", to: "SW-GSM-18", verify: "partial" }, // enter error state

    { from: "TC-015", to: "SW-ARC-01", verify: "full" }, // time and sequence
    { from: "TC-015", to: "SW-ARC-02", verify: "full" }, // visible loss
    { from: "TC-015", to: "SW-ARC-03", verify: "full" }, // recording control
    { from: "TC-015", to: "SW-ARC-07", verify: "full" }, // recorded streams
    { from: "TC-015", to: "SW-ARC-08", verify: "full" }, // sessions

    { from: "TC-016", to: "SW-GSM-13", verify: "full" }, // sessions
    // { from: "TC-016", to: "SW-GSM-09", verify: "full" }, // TODO: do we fulfill this even if we don't check the 500 ms? so basically just the audio part?
    { from: "TC-016", to: "SW-OBR-07", verify: "full" }, // 

    { from: "TC-017", to: "SW-AXN-06", verify: "full" }, // 
    { from: "TC-017", to: "SW-AXN-07", verify: "full" }, // 
    { from: "TC-017", to: "SW-AXN-11", verify: "full" }, // 
    { from: "TC-017", to: "SW-AXN-14", verify: "full" }, // 
    { from: "TC-017", to: "SW-OBR-16", verify: "partly" }, // every obr node shall join the graph named by the config



    { from: "TC-018", to: "SW-AXN-01", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-02", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-03", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-04", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-06", verify: "partly" }, // we detect whether it connects all nodes to the mesh, but the loss timing not assessed
    { from: "TC-018", to: "SW-AXN-07", verify: "partly" }, // 
    { from: "TC-018", to: "SW-AXN-08", verify: "full" }, // 
    { from: "TC-018", to: "SW-ACQ-11", verify: "full" }, // 
    { from: "TC-018", to: "SW-ACQ-12", verify: "full" }, // 


    { from: "TC-018", to: "SW-AXN-10", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-12", verify: "full" }, // 
    { from: "TC-018", to: "SW-AXN-13", verify: "full" }, // 

    { from: "TC-019", to: "SW-AXN-05", verify: "full" }, // 
    { from: "TC-019", to: "SW-AXN-09", verify: "full" }, // 
    { from: "TC-019", to: "SW-AXN-15", verify: "full" }, // 

    // maybe do obr-10 partly here?
    // we could do sth like this here when checking streams anyway...
    // While acquiring, the obr acquisition shall deliver the raw ecog of the configured channels in chunks of the configured size, at the configured sampling rate and gain.


    { from: "TC-020", to: "SW-ACQ-01", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-02", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-07", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-08", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-17", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-16", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-17", verify: "full" }, // 
    { from: "TC-020", to: "SW-ACQ-18", verify: "full" }, // 
    { from: "TC-020", to: "SW-OBR-07", verify: "partly" }, // 
    { from: "TC-020", to: "SW-OBR-11", verify: "partly" }, // 
    { from: "TC-020", to: "SW-OBR-13", verify: "partly" }, // 

    { from: "TC-021", to: "SW-ACQ-03", verify: "full" }, // 
    { from: "TC-021", to: "SW-ACQ-04", verify: "full" }, // 
    { from: "TC-021", to: "SW-ACQ-05", verify: "full" }, // 
    { from: "TC-021", to: "SW-ACQ-06", verify: "full" }, // 
    { from: "TC-021", to: "SW-ACQ-13", verify: "full" }, // 
    { from: "TC-021", to: "SW-OBR-02", verify: "full" }, // 


    { from: "TC-022", to: "SW-ACQ-09", verify: "full" }, // 
    { from: "TC-022", to: "SW-ACQ-10", verify: "full" }, // 
    { from: "TC-022", to: "SW-ACQ-14", verify: "full" }, // 
    { from: "TC-022", to: "SW-ACQ-15", verify: "full" }, // 

    { from: "TC-023", to: "SW-DEC-02", verify: "full" }, // 
    { from: "TC-023", to: "SW-DEC-03", verify: "full" }, // 
    { from: "TC-023", to: "SW-DEC-04", verify: "full" }, // 
    { from: "TC-023", to: "SW-DEC-06", verify: "full" }, //
    { from: "TC-023", to: "SW-OBR-03", verify: "full" }, // 
    { from: "TC-023", to: "SW-OBR-04", verify: "full" }, // TODO not reeeally part of GSM
    { from: "TC-023", to: "SW-DEC-09", verify: "partly" }, // TODO pair with unit tests to make it "full" imo


    { from: "TC-024", to: "SW-DEC-05", verify: "full" }, // 
    { from: "TC-024", to: "SW-DEC-07", verify: "full" }, // 
    { from: "TC-024", to: "SW-DEC-08", verify: "full" }, // 
    { from: "TC-024", to: "SW-DEC-10", verify: "full" }, // 
    { from: "TC-024", to: "SW-OBR-05", verify: "full" }, // 
    { from: "TC-024", to: "SW-OBR-03", verify: "partly" }, // claimed only partly as the test uses a mock acq. 
    { from: "TC-024", to: "SW-OBR-05", verify: "full" }, // claimed only partly as the test uses a mock acq. 



    // 04 maybe also to positioning although we also need to test the reject
    // TODO SW-OBR-10 can probably be added almost everywhere as partly
]
};
