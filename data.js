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
            description: "Test system behavior for safe handling of a system manager loss (crash and hang)",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller, and verify the system reaches Ready",
                    "1. System manager logs phases Launching, Connecting, Positioning, and Ready with corresponding audio cues"],
                ["2. Simulate a long press (electrically or mechanically) and verify the system reaches Active",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Send SIGKILL to the system manager",
                    "3. Systemd records the system manager with ExecMainStatus=9"],
                ["4. Verify mock stim-core receives the safe-state (Standby) command within 5 s",
                    "4. Mock stim-core logs receipt of the Standby command within 5 s of SIGKILL"],
                ["5. Restart to phase Active, send SIGSTOP to the system manager, and verify safe-state fallback after the 10 s hang timeout",
                    "5. After 10 s unresponsive, mock stim-core logs receipt of the Standby command within 5 s"]
            ]
        } },
        { id: "TC-002", label: "TC-002", table: {
            testName: "Automatic Start Sequence",
            description: "Test execution of automatic start sequence and recovery after WiCap loss",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and a predefined power consumption sequence for obr-acquisition",
                    "1. System launches and system manager logs phase Connecting"],
                ["2. Verify the system enters Positioning automatically",
                    "2. System manager logs all connected events with corresponding audio cues and obr-acquisition logs receipt of the start-positioning command"],
                ["3. Verify tables are uploaded to mock stim-core",
                    "3. System manager logs upload succeeded"],
                ["4. Verify the power consumption values",
                    "4. System manager logs the predefined power consumption values"],
                ["5. Verify the system enters phase Ready automatically once average power consumption exceeds 25 mA for 5 s",
                    "5. Acquisition logs receipt of stop-positioning and start-acquisition after current > 25 mA for 5 s; system manager logs phase Ready"],
                ["6. Simulate a WiCap loss",
                    "6. System manager logs WiCap lost and corresponding audio cue"],
                ["7. Verify steps 2 to 5 are automatically executed again",
                    "7. The same log sequence defined in steps 2 to 5"]
            ]
        } },
        { id: "TC-003", label: "TC-003", table: {
            testName: "Battery Handling",
            description: "Test battery telemetry, state-of-charge estimation, and low-battery shutdown from Active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, an observer node subscribing to system manager publications, and a mock I2C backend with a predefined battery voltage sequence",
                    "1. System manager logs phase Ready"],
                ["2. Verify the system manager publishes battery values according to the predefined sequence, plus CPU load, memory use, disk use, and temperature at the configured telemetry interval (5 s, or 10 s if updated)",
                    "2. Observer node receives battery values matching the predefined sequence, CPU load, memory use, disk use, and temperature within the configured interval"],
                ["3. Simulate a long press (electrically or mechanically) and verify the system reaches Active",
                    "3. System manager logs a long press, phase Countdown, and phase Active"],
                ["4. Simulate battery state of charge falling below 5% and verify Standby and shutdown",
                    "4. System manager logs the low-battery audio cue, mock stim-core logs receipt of the Standby command, and system manager initiates shutdown"]
            ]
        } },
        { id: "TC-004", label: "TC-004", table: {
            testName: "Shutdown Behavior",
            description: "Test system behavior during user-initiated shutdown",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press (electrically or mechanically) and verify the system reaches Active",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Simulate a 2 s shutdown button press (electrically or mechanically)",
                    "3. System manager logs shutdown-request and corresponding audio cue"],
                ["4. Verify mock stim-core receives the Standby (since Active) or stop command",
                    "4. Mock stim-core logs receipt of the Standby or stop command"],
                ["5. After the system has shut down, reboot",
                    "5. System manager logs phase Ready"],
                ["6. Verify each module exited within 30 s",
                    "6. Timing difference (from previous-session journald logs) between shutdown command and each module exiting is < 30 s"]
            ]
        } },
        { id: "TC-005", label: "TC-005", table: {
            testName: "Invalid Configuration Handling",
            description: "Test system startup refusal with invalid configs, non-Standby safe-state, and missing audio files",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and an invalid (non-Standby) safe-state",
                    "1. System manager refuses to start and logs session refused, phase Error, alert audio cue, and reason"],
                ["2. Launch the system with a mock stim-core, a mock controller, and representative invalid configuration values (e.g., out-of-range numeric parameter, missing required field)",
                    "2. System manager refuses to start and logs session refused, phase Error, alert audio cue, and reason"],
                ["3. Launch the system with a mock stim-core, a mock controller, and a missing or unreadable configured audio file",
                    "3. System manager refuses to start and logs session refused, phase Error, alert audio cue, and reason"]
            ]
        } },
        { id: "TC-006", label: "TC-006", table: {
            testName: "Countdown Handling",
            description: "Test countdown cancellation on any button press and normal 5 s completion to Active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press",
                    "2. System manager logs a long press"],
                ["3. Verify the system enters phase Countdown and audio starts playing",
                    "3. System manager logs phase Countdown and the countdown audio cue"],
                ["4. Simulate a long press during phase Countdown",
                    "4. System manager logs a long press"],
                ["5. Verify the system aborts Countdown and returns to Ready",
                    "5. System manager logs Countdown aborted, the aborted audio cue, followed by phase Ready and its audio cue"],
                ["6. Repeat steps 2 to 5 using a single press and a double press to cancel",
                    "6. The same abort log sequence defined in steps 2 to 5"],
                ["7. Simulate a long press and let the countdown finish without interruption",
                    "7. After ~5 s, system manager logs phase Active"]
            ]
        } },
        { id: "TC-007", label: "TC-007", table: {
            testName: "State Machine",
            description: "Test state machine transitions, DecoderEval threshold audio cues, and lease-less Standby stop",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and a mock decoder with a predefined prediction sequence (including a 2-sample > 80% burst and a 3-sample > 80% burst)",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a double press (electrically or mechanically) and verify the press is ignored",
                    "2. System manager logs double press, plays the ignored audio cue, and stays in phase Ready"],
                ["3. Simulate a single press and verify phase DecoderEval with thresholded class audio cues",
                    "3. System manager logs single press, phase DecoderEval, plays no class audio cue for the 2-sample burst, and plays the class audio cue for the 3-consecutive-sample > 80% burst"],
                ["4. Simulate a double press, verify the press is ignored, and phase stays DecoderEval with predictions continuing",
                    "4. System manager logs double press, plays the ignored audio cue, remains in phase DecoderEval, and continues playing thresholded class audio cues"],
                ["5. Simulate a single press",
                    "5. System manager logs single press and phase Ready"],
                ["6. Simulate a single press and verify phase DecoderEval",
                    "6. System manager logs single press, phase DecoderEval, and thresholded class audio cues"],
                ["7. Simulate a long press and verify phase change to Active via Countdown",
                    "7. System manager logs a long press, phase Countdown, and phase Active"],
                ["8. Simulate system manager losing the stim-core lease",
                    "8. System manager logs lease lost"],
                ["9. Simulate any press and verify Standby is sent without lease within 2 s",
                    "9. System manager logs the press, mock stim-core logs receipt of the Standby command within 2 s, and system manager logs phase Standby with corresponding audio cue"],
                ["10. Verify the phase does not automatically resume Active",
                    "10. System manager remains in Standby and does not log phase Active"]
            ]
        } },
        { id: "TC-008", label: "TC-008", table: {
            testName: "Start Conditions",
            description: "Test stimulation refusal when representative start conditions, lease, or controller setup are not met",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press and verify phase change",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Simulate any press and verify the phase becomes Standby",
                    "3. System manager logs the corresponding press and phase Standby with corresponding audio cue"],
                ["4. Simulate a long press with a failed start condition (e.g., module not ready)",
                    "4. System manager logs a long press, plays the NotSent audio cue, and stays in phase Standby"],
                ["5. Repeat step 4 without a device lease for mock stim-core and with an incorrectly set controller (full start table covered in unit tests)",
                    "5. System manager logs a long press, plays the NotSent audio cue, and stays in phase Standby"],
                ["6. Simulate a single press and verify the press is ignored",
                    "6. System manager logs single press and the ignored audio cue"],
                ["7. Simulate a double press and verify phase change to Ready",
                    "7. System manager logs double press and phase Ready with corresponding audio cue"],
                ["8. Verify the phase is never Active between steps 3 and 7",
                    "8. System manager does not log phase Active between steps 3 and 7"]
            ]
        } },
        { id: "TC-009", label: "TC-009", table: {
            testName: "Archiver Loss Handling",
            description: "Test archiver low-space fault handling while keeping stimulation active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press (electrically or mechanically) and verify phase change",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Simulate free space on SD card falling below 512 MiB",
                    "3. Archiver closes the recording session cleanly and reports a fault naming the cause; system manager logs receipt of the fault"],
                ["4. Verify stimulation stays Active and archiver loss is announced",
                    "4. System manager remains in phase Active, mock stim-core receives no Standby command, and system manager logs the archiver-loss audio cue"],
                ["5. Simulate a system restart and verify archiver loss announcement at startup",
                    "5. System manager logs the archiver-loss audio cue before phase Ready"]
            ]
        } },
        { id: "TC-010", label: "TC-010", table: {
            testName: "Archiver Start Conditions",
            description: "Test archiver startup refusal on representative invalid configs and insufficient free space",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and representative invalid archiver configs (e.g., non-writable root path, negative free-space limit)",
                    "1. Archiver refuses to start and reports the fault; system manager logs phase Error and the error audio cue"],
                ["2. Launch the system with a mock stim-core, a mock controller, and less than 2 GiB of free space",
                    "2. Archiver refuses to start recording and logs a fault naming the free-space cause; system manager logs phase Error and the error audio cue"]
            ]
        } },
        { id: "TC-011", label: "TC-011", table: {
            testName: "Abnormal End",
            description: "Test system behavior and archive integrity after sudden power loss",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, live external logging of journald logs, and high-frequency stdout prints",
                    "1. System manager logs phase Ready"],
                ["2. Reduce the programmable power supply to 0 V",
                    "2. Gateway powers off immediately"],
                ["3. Restore the programmable power supply to 3.7 V",
                    "3. System manager logs the abnormal-shutdown audio cue, then phase Ready"],
                ["4. Open the pre-cut session archive offline and check data loss and readability",
                    "4. All recorded data prior to the cutoff parses cleanly offline, and timing difference between the last archiver record and the last live journald log is < 5 s"]
            ]
        } },
        { id: "TC-012", label: "TC-012", table: {
            testName: "Safe-State",
            description: "Test Standby transition within 500 ms when a fault occurs during Active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press and verify phase change",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Simulate system manager losing the stim-core lease",
                    "3. System manager logs lease lost"],
                ["4. Simulate acquisition sending a fault to system manager",
                    "4. System manager logs receipt of fault and the error audio cue"],
                ["5. Verify mock stim-core receives Standby within 500 ms of fault injection",
                    "5. Mock stim-core logs receipt of the Standby command within 500 ms of fault injection"],
                ["6. Simulate acquisition sending fault cleared to system manager",
                    "6. System manager logs receipt of fault cleared"],
                ["7. Verify system enters phase Standby and does not automatically become Active afterwards",
                    "7. System manager logs phase Standby and does not log phase Active after Error/Standby"]
            ]
        } },
        { id: "TC-013", label: "TC-013", table: {
            testName: "Audio Failures",
            description: "Test system behavior when audio output fails at startup or during Active",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core, a mock controller, and an unavailable audio output sink",
                    "1. System manager logs phase Error, refuses to operate, and triggers any independent non-audio fallback indicator if configured"],
                ["2. Launch the system with a mock stim-core, a mock controller, and functional audio",
                    "2. System manager logs phase Ready"],
                ["3. Simulate a long press (electrically or mechanically) and verify phase change",
                    "3. System manager logs a long press, phase Countdown, and phase Active"],
                ["4. Inject an audio playback failure while in Active",
                    "4. Mock stim-core logs receipt of Standby and system manager logs phase Error"],
                ["5. Simulate button presses and verify no state/phase change",
                    "5. System manager logs no phase changes; fallback alert and shutdown are logged after 10 s"],
                ["6. Repeat steps 2 to 4, clearing the audio fault within < 10 s",
                    "6. System manager transitions to phase Standby after clearing the fault"],
                ["7. Verify the phase does not become Active after the audio fault injection",
                    "7. System manager does not log phase Active after Error"]
            ]
        } },
        { id: "TC-014", label: "TC-014", table: {
            testName: "Standby Unreachable",
            description: "Test Standby retry escalation and shutdown when stim-core refuses Standby",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the system with a mock stim-core and a mock controller",
                    "1. System manager logs phase Ready"],
                ["2. Simulate a long press and verify phase change",
                    "2. System manager logs a long press, phase Countdown, and phase Active"],
                ["3. Simulate any press while mock stim-core refuses Standby",
                    "3. Mock stim-core logs 5 Standby commands (~1 s apart); system manager logs the press, the alert audio cue, and initiates gateway shutdown after 5 failed attempts"]
            ]
        } },
        { id: "TC-015", label: "TC-015", table: {
            testName: "Archiver Handling",
            description: "Test standalone obr-archiver recording control, multi-stream capture, timestamps, and gap visibility",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-archiver standalone with two temporary publishers streaming predefined data across all registered streams and log UTC start time",
                    "1. Archiver logs recording started across all registered streams"],
                ["2. Command archiver to stop recording",
                    "2. Archiver logs recording stopped"],
                ["3. Request status from archiver",
                    "3. Archiver returns recording status (idle), session path, bytes written, drops, and gaps"],
                ["4. Command archiver to restart recording",
                    "4. Archiver logs recording started"],
                ["5. Request status from archiver",
                    "5. Archiver returns recording status (running), session path, bytes written, drops, and gaps"],
                ["6. After the predefined sequence completes, send a clean shutdown command to archiver",
                    "6. Archiver closes the session cleanly and exits with code 0"],
                ["7. Verify the archiver's session layout and UTC timestamp",
                    "7. Session is saved to its own UTC-named directory under the configured root with its config record, and the UTC start time matches the host log within 1 s"],
                ["8. Verify message timing and metadata",
                    "8. Each message is recorded with log time and publish time at 1 ns resolution; array messages include sequence number, source time, and index labels; stop/start recording gap is visible"],
                ["9. Inject a skipped sequence number or dropped record in the predefined stream and verify archive visibility",
                    "9. Archive explicitly flags the missing record as a sequence gap or dropped record"]
            ]
        } },
        { id: "TC-016", label: "TC-016", table: {
            testName: "System Manager Startup",
            description: "Test audio device initialization and startup audio cue timing on Radxa",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Boot Radxa with a mock stim-core and a mock controller, collecting journald logs since boot",
                    "1. System manager logs phase Ready"],
                ["2. Verify the startup audio cue plays within 30 s using monotonic boot timestamps (immune to NTP jumps)",
                    "2. Monotonic timestamp difference from systemd system start to system manager logging the startup audio cue is <= 30 s"]
            ]
        } },
        { id: "TC-017", label: "TC-017", table: {
            testName: "Axon Mesh",
            description: "Test standalone Axon peer discovery, latched notifications, reconnection, and graph admission",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch standalone Axon test nodes: a publisher (with predefined latched notifications), an observer, and a node configured for a different graph name",
                    "1. Axon connects the publisher and observer to the configured graph; the wrong-graph node is not admitted"],
                ["2. Start with the observer disconnected while the publisher sends notifications on its latched topic",
                    "2. Axon retries connecting the observer to the mesh"],
                ["3. Allow the observer to join after the publisher has already sent latched notifications",
                    "3. Observer joins the mesh, receives the latest latched notification, and peers are notified of the observer joining"],
                ["4. Verify notification ordering",
                    "4. Observer receives the publisher's notifications in the exact published order"],
                ["5. Disconnect the observer from the mesh while the publisher sends a new latched notification",
                    "5. Remaining peers are notified of the observer leaving within 5 s, and Axon retries reconnecting the observer"],
                ["6. Allow the observer to rejoin the mesh",
                    "6. Peers are notified of the observer joining and the observer receives the latest latched notification"]
            ]
        } },
        { id: "TC-018", label: "TC-018", table: {
            testName: "Axon Communication",
            description: "Test standalone Axon notifications, RPCs, streaming, latency, broadcast, status, and peer isolation on Radxa",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch standalone Axon test nodes on Radxa: a publisher (predefined notifications, RPCs, stream, and broadcast commands) and two observer nodes",
                    "1. All nodes join the brokerless peer-to-peer mesh"],
                ["2. Verify notification delivery and ordering",
                    "2. Observer receives publisher notifications in the exact published order"],
                ["3. Execute a healthy typed RPC from publisher to observer",
                    "3. Axon delivers the request and returns the typed reply within caller timeout + 500 ms"],
                ["4. Trigger a handler error and a timeout error on the RPC path",
                    "4. Axon returns the handler error or timeout error within caller timeout + 500 ms"],
                ["5. Verify stream header, payload integrity, and delivery latency",
                    "5. Observer receives the stream header (channel names, data type, nominal rate) before data starts; each chunk arrives unchanged within 100 ms of publish"],
                ["6. Verify chunk sequence numbering",
                    "6. Observer receives chunks with strictly consecutive sequence numbers unless a chunk was intentionally dropped"],
                ["7. Verify monotonic source-time propagation across a derived chunk",
                    "7. Publisher stamps chunks with a monotonic source time, and a derived chunk preserves the source time of its input chunk"],
                ["8. Verify broadcast command handling",
                    "8. Axon delivers the broadcast command to both observers and returns each observer's acknowledgement to the publisher"],
                ["9. Send a get_status request from publisher to observer",
                    "9. Axon answers within 1 s with framework status and observer module state"],
                ["10. Send SIGKILL to the second observer and verify isolation",
                    "10. Mesh detects the second observer leaving while the first observer continues receiving notifications, broadcasts, and stream chunks"]
            ]
        } },
        { id: "TC-019", label: "TC-019", table: {
            testName: "Node States",
            description: "Test standalone Axon node lifecycle, loopback operator inspection, and exclusive lease TTL",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch standalone Axon test nodes (a lease-holder node with predefined notifications and a second contender node) plus an operator client on loopback",
                    "1. Operator client discovers the nodes on loopback and the lease-holder node holds the named lease"],
                ["2. Verify every node runs through the standard lifecycle steps",
                    "2. Every node runs through configure, start, and periodic tick"],
                ["3. Verify the operator client can subscribe to notifications and invoke RPCs",
                    "3. Operator receives the lease-holder's notifications in the correct predefined sequence and successfully invokes RPCs"],
                ["4. Send kill -STOP to the lease-holder node so the lease is not renewed",
                    "4. Lease is freed no later than its TTL after the last renewal"],
                ["5. Send kill -CONT to unfreeze the lease-holder node and re-request the lease",
                    "5. Lease-holder node re-acquires the named lease"],
                ["6. Attempt to assign a second concurrent lease with the same name to the contender node",
                    "6. Second lease request is refused while held"],
                ["7. Trigger a clean shutdown of the test nodes",
                    "7. Each node enters the shutdown state and exits with exit code 0"]
            ]
        } },
        { id: "TC-020", label: "TC-020", table: {
            testName: "Launching, Connection, Saving, and Shutdown",
            description: "Verify standalone obr-acquisition discovery, calibration, transient RF retries, config checks, recording, and shutdown",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-acquisition standalone with a mock backend (predefined ECoG), configured terminal, and several calibration files where only one matches the implant RFID",
                    "1. Terminal and implant connect, matching calibration file is uploaded, and each connection is reported"],
                ["2. Launch obr-acquisition standalone simulating the terminal not being found",
                    "2. Acquisition scans for the terminal at least every 500 ms and reports a fault after the configured connection timeout"],
                ["3. Launch obr-acquisition standalone with (a) implant absent > 5 s then found by RFID, and (b) transient RF errors injected on connect (fail 4x then succeed, and fail 5x)",
                    "3. After 5 s acquisition connects by RFID; transient RF errors retry up to 5 attempts total (succeeding if recovered <= 5, faulting after 5)"],
                ["4. Launch obr-acquisition standalone with only non-matching calibration files",
                    "4. Implant connects without calibration and reports that no calibration file matched"],
                ["5. Launch obr-acquisition standalone with representative out-of-range settings (e.g., unsupported sampling rate, invalid gain)",
                    "5. Acquisition refuses to start"],
                ["6. Launch obr-acquisition standalone as in step 1 and command start-acquisition with recording enabled",
                    "6. Acquisition enters acquiring state and streams ECoG"],
                ["7. Verify recorded output files",
                    "7. Predefined ECoG data is saved in both SMR and RAW formats"],
                ["8. Send a shutdown command to obr-acquisition",
                    "8. Acquisition stops acquiring and disconnects every implant and terminal before exiting"]
            ]
        } },
        { id: "TC-021", label: "TC-021", table: {
            testName: "Positioning, Disconnection, and Link Tests",
            description: "Test standalone obr-acquisition positioning, command gating, link tests, disconnection recovery, and implant telemetry",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-acquisition standalone with a mock backend where the implant is not yet able to connect",
                    "1. Acquisition reports scanning/connecting state"],
                ["2. Send start-acquisition and throughput/latency link-test requests while the implant is disconnected",
                    "2. Obr-acquisition refuses both start-acquisition and link-test requests"],
                ["3. Connect implant and request start-positioning with simulated power consumption < 25 mA",
                    "3. Obr-acquisition enters positioning and reports power consumption at least every 500 ms"],
                ["4. Send start-acquisition while positioning is active",
                    "4. Obr-acquisition refuses the start-acquisition command"],
                ["5. Send stop-positioning and then start-acquisition",
                    "5. Obr-acquisition transitions through idle to acquiring"],
                ["6. Send start-positioning and link-test requests while acquiring",
                    "6. Obr-acquisition refuses both start-positioning and link-test requests"],
                ["7. Send stop-acquisition, then request throughput and latency tests while connected and idle/positioning",
                    "7. Obr-acquisition transitions to idle and returns throughput and latency test results"],
                ["8. Resume acquisition, then simulate terminal or implant disconnection",
                    "8. Obr-acquisition stops acquisition (or positioning), reports the disconnection, and searches for the device again"],
                ["9. Reconnect terminal/implant and verify implant monitoring telemetry",
                    "9. Obr-acquisition reports supply voltage and current at least every 5 s and temperature at least every 20 s"],
                ["10. Simulate implant supply voltage dropping below 3.05 V",
                    "10. Obr-acquisition raises a low-voltage alert"]
            ]
        } },
        { id: "TC-022", label: "TC-022", table: {
            testName: "ECoG Handling",
            description: "Test standalone obr-acquisition ECoG header, chunk labels, content/gain, latency, settle time, and data timeout on Radxa and PC platforms",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-acquisition standalone with a mock backend streaming a synthetic channel ramp and a test subscriber (run on both Radxa and PC platform)",
                    "1. Acquisition connects and starts acquiring on start-acquisition command"],
                ["2. Verify stream header, chunk labels, and raw ECoG content according to configuration",
                    "2. Subscriber receives the stream header (channel names, sampling rate, samples per chunk) before chunk 0; each chunk carries segment number and first-sample index; streamed values match configured channels, chunk size, rate, and gain"],
                ["3. Verify ECoG delivery latency on each target platform",
                    "3. Computed latency (publish time minus source time) is < 50 ms on both Radxa and PC platforms"],
                ["4. Verify settle time delay after start-acquisition",
                    "4. Timing difference between start-acquisition acknowledgement and first chunk publish time is >= configured settle time"],
                ["5. Simulate loss of raw ECoG data from the connected implant",
                    "5. Obr-acquisition reports a fault after the configured data timeout (default 15 s), disconnects its devices, and searches for them again"]
            ]
        } },
        { id: "TC-023", label: "TC-023", table: {
            testName: "Decoder Startup, Config, and Streaming",
            description: "Test standalone obr-decoder model/config loading, class-name headers, framing, labels, and inference latency",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-decoder standalone with a missing configuration file or missing tflite model",
                    "1. Obr-decoder refuses to start and reports an error"],
                ["2. Launch obr-decoder standalone with a valid tflite model and a configuration file without class names",
                    "2. Obr-decoder starts and publishes prediction values in the class order of the model"],
                ["3. Launch obr-decoder standalone with a valid tflite model and a configuration file containing class names",
                    "3. Obr-decoder announces the configured class names in the prediction stream header and publishes predictions in model class order"],
                ["4. Stream synthetic ECoG chunks with known non-zero segment numbers and sample indices to obr-decoder and inspect frames, labels, and latency (run on Radxa and PC platform)",
                    "4. Decoder buffers up to 5000 samples into model-sized frames, tags each prediction with the exact segment and last-sample index of its source frame, and publishes within 50 ms of model return on each target platform"]
            ]
        } },
        { id: "TC-024", label: "TC-024", table: {
            testName: "Decoder Safety Guards",
            description: "Test standalone obr-decoder forced idle, ECoG validity rejection, discontinuity reset, output bounds, and stale prediction drop",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-decoder standalone with valid synthetic ECoG, send stop_decoding, resume, and then pause ECoG input for > 250 ms before resuming",
                    "1. On both stop_decoding and the > 250 ms input deadline, decoder publishes one forced idle prediction and no further predictions until valid frames resume"],
                ["2. Inject non-finite (NaN/Inf), saturated, and flat/disconnected ECoG samples into the stream",
                    "2. Decoder publishes no predictions for invalid frames, stops decoding, and emits one forced idle prediction"],
                ["3. Inject a break in segment number or sample index followed by valid ECoG chunks",
                    "3. Decoder resets model state and publishes no predictions until configured warm-up frames complete"],
                ["4. Launch obr-decoder standalone with a test model producing NaN or out-of-range outputs",
                    "4. Decoder suppresses invalid outputs and publishes no non-finite or out-of-range predictions"],
                ["5. Stream ECoG chunks with progressively increasing source-time age crossing the 500 ms threshold",
                    "5. Decoder publishes predictions while prediction age (publish time minus source time) is <= 500 ms and discards predictions once age exceeds 500 ms"]
            ]
        } },
        { id: "TC-025", label: "TC-025", table: {
            testName: "Model and Configuration Identity",
            description: "Test that OBR verifies model and configuration identity for the intended user before decoding",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch the gateway configuration with matching user identity across the decoding model metadata, OBR configuration, and activity bundle",
                    "1. Startup validation passes and system manager logs phase Ready"],
                ["2. Launch the gateway configuration with a mismatched model or configuration identity (e.g., another user's model or swapped bundle)",
                    "2. Startup validation fails; system refuses to decode and reports an identity mismatch error"]
            ]
        } },
        { id: "TC-026", label: "TC-026", table: {
            testName: "Gateway Pipeline Latency, Loopback Isolation, and Startup Gating",
            description: "Test loopback-only gateway operation, ECoG-to-prediction pipeline latency under archiving, and startup when stim-core is already in Standby",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Boot Radxa with all non-loopback network interfaces disabled and run obr-acquisition, axon, obr-decoder, obr-archiver, and system manager with mock stim-core idle",
                    "1. All OBR modules connect over loopback, system manager logs phase Ready, and ECoG and predictions stream without any external network interface"],
                ["2. Measure end-to-end OBR pipeline latency from mock ECoG chunk receipt (source time) to published prediction on Axon while obr-archiver is recording",
                    "2. End-to-end ECoG-to-prediction latency stays within OBR's 200 ms sum budget and below the 500 ms maximum prediction age"],
                ["3. Launch OBR while mock stim-core already reports Standby at boot",
                    "3. System manager reaches Standby/Ready and sends no command to begin stimulation modulation automatically"]
            ]
        } },
        { id: "TC-027", label: "TC-027", table: {
            testName: "PC System Manager Smoke Suite",
            description: "Test desktop obr-pc-system-manager startup validation, GDP TCP server, notification forwarding, subprocess crash recovery, critical errors, and shutdown",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-pc-system-manager with an occupied server port or invalid config, and repeat with a non-writable output directory",
                    "1. Obr-pc-system-manager refuses to start in both cases"],
                ["2. Launch obr-pc-system-manager with a valid config, connect a mock GDP TCP client, register valid and invalid endpoint IDs, and send unroutable and malformed messages",
                    "2. Creates YYYYMMDD_HHMMSS session directory, launches configured subprocesses, accepts valid endpoint registration, rejects invalid ID, replies NACK to unroutable message, and logs/discards malformed message"],
                ["3. Request health status from GDP and stream module notifications",
                    "3. Health status reports latest subprocess states and notifications forward to GDP within 50 ms"],
                ["4. Kill a subprocess with a recoverable exit code 4 times, then inject a critical error and send an operational command from GDP",
                    "4. Notifies GDP, logs exit codes, restarts subprocess up to 3 times; broadcasts critical error within 5 s and rejects subsequent operational commands"],
                ["5. Send a GDP shutdown request and inspect the session directory",
                    "5. Every desktop module exits within 30 s, obr-pc-system-manager exits cleanly, and the session directory contains subprocess logs and a copy of the active config"]
            ]
        } },
        { id: "TC-028", label: "TC-028", table: {
            testName: "ABSD Manager Smoke Suite",
            description: "Test desktop obr-absd-manager launch checks, process restart policy, FieldTrip ECoG bridging, cue/training relay, TCP health check, and stale prediction filtering",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Launch obr-absd-manager with invalid scenario, model, or executable paths, then launch with a valid mock ABSD executable",
                    "1. Refuses start when any path check fails; valid start launches mock ABSD with SWDS parameters and reports ABSD version, scenario, and model path on request"],
                ["2. Terminate mock ABSD before its first prediction, then terminate it again after it has emitted a prediction",
                    "2. Automatically relaunches ABSD when it exits before the first prediction; treats post-prediction exit as final until the next start command"],
                ["3. Stream ECoG through the FieldTrip buffer server with a > 1 s gap, and send cue/training commands while ABSD is connected and while disconnected",
                    "3. Serves ECoG to ABSD, writes backup frames during the > 1 s gap, relays operator commands while connected, and rejects them when disconnected"],
                ["4. Emit fresh predictions and > 500 ms stale predictions from mock ABSD, then drop the ABSD TCP interface and wait 15 s",
                    "4. Publishes ordered class names first, forwards fresh predictions within 50 ms, discards stale (> 500 ms) predictions, detects TCP loss within 15 s, and terminates ABSD on stop/shutdown"]
            ]
        } },
        { id: "TC-029", label: "TC-029", table: {
            testName: "Package Install and Dual-Configuration Parity",
            description: "Test single deployable package installation, per-module OS process contract, and shared obr-acquisition across Gateway and Desktop",
            columns: ["Test Steps", "Expected Results"],
            rows: [
                ["1. Install the single OBR deployable package onto a clean target OS image defined in the SWAD",
                    "1. Package installs cleanly with all OBR modules and runtime dependencies included"],
                ["2. Launch the gateway configuration on Radxa and inspect running processes and module status",
                    "2. Each OBR module runs as its own OS process, monitored by system manager, and answers status and module-contract commands"],
                ["3. Launch the desktop configuration on the PC platform using the same installed package",
                    "3. Desktop configuration acquires ECoG and serves GDP/ABSD using the identical obr-acquisition module"]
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
    { from: "TC-002", to: "med-docker" }, // optional bench check on med-radxa
    { from: "TC-003", to: "med-radxa" },
    { from: "TC-003", to: "med-unit" },
    { from: "TC-004", to: "med-radxa" },
    { from: "TC-004", to: "med-unit" },
    { from: "TC-005", to: "med-docker" },
    { from: "TC-005", to: "med-unit" },
    { from: "TC-006", to: "med-docker" },
    { from: "TC-007", to: "med-radxa" },
    { from: "TC-008", to: "med-docker" },
    { from: "TC-009", to: "med-radxa" },
    { from: "TC-010", to: "med-docker" },
    { from: "TC-011", to: "med-pps" },
    { from: "TC-011", to: "med-radxa" },
    { from: "TC-012", to: "med-docker" },
    { from: "TC-013", to: "med-radxa" }, // docker can't reach audio sink cleanly
    { from: "TC-014", to: "med-docker" },
    { from: "TC-015", to: "med-docker" }, // standalone archiver
    { from: "TC-016", to: "med-radxa" }, // timing tested on target device
    { from: "TC-017", to: "med-docker" }, // standalone axon mesh
    { from: "TC-018", to: "med-radxa" }, // standalone axon comms; 100 ms timing requirement
    { from: "TC-019", to: "med-docker" }, // standalone axon node states
    { from: "TC-020", to: "med-docker" }, // standalone obr-acquisition
    { from: "TC-021", to: "med-docker" }, // standalone obr-acquisition
    { from: "TC-022", to: "med-radxa" }, // standalone obr-acquisition; SW-ACQ-15
    { from: "TC-022", to: "med-pc-sm-platform" }, // standalone obr-acquisition; SW-ACQ-15
    { from: "TC-023", to: "med-docker" }, // standalone obr-decoder
    { from: "TC-023", to: "med-radxa" }, // SW-DEC-05 inference latency on target platform
    { from: "TC-023", to: "med-pc-sm-platform" }, // SW-DEC-05 inference latency on target platform
    { from: "TC-024", to: "med-docker" }, // standalone obr-decoder safety guards
    { from: "TC-025", to: "med-docker" }, // model & configuration identity check
    { from: "TC-026", to: "med-radxa" }, // loopback isolation, pipeline latency, startup Standby
    { from: "TC-027", to: "med-pc-sm-platform" }, // desktop obr-pc-system-manager smoke suite
    { from: "TC-028", to: "med-pc-sm-platform" }, // desktop obr-absd-manager smoke suite
    { from: "TC-029", to: "med-radxa" }, // package install & process contract on Radxa
    { from: "TC-029", to: "med-pc-sm-platform" }, // shared acquisition parity on PC platform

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
   


    // TC to high/low level requirements (verify: full | partial)
    { from: "TC-001", to: "SW-OBR-09", verify: "full" }, // tests SM crash (SIGKILL) and 10 s hang (SIGSTOP) -> Standby <= 5 s
    { from: "TC-001", to: "SW-OBR-06", verify: "partial" }, // tests user control
    { from: "TC-001", to: "SW-GSM-06", verify: "partial" }, // tests the right button press we inject is recognized
    { from: "TC-001", to: "SW-OBR-08", verify: "partial" }, // tests safe state on fault
    { from: "TC-001", to: "SW-GSM-09", verify: "partial" }, // tests audios are logged for phase changes
    { from: "TC-001", to: "SW-GSM-01", verify: "partial" }, // tests automatic start as well
    { from: "TC-001", to: "SW-GSM-05", verify: "partial" }, // long press verified
    { from: "TC-001", to: "SW-GSM-08", verify: "partial" }, // tests the state we expect during the test

    { from: "TC-002", to: "SW-GSM-01", verify: "full" },
    { from: "TC-002", to: "SW-OBR-01", verify: "full" }, // includes WiCap loss + automatic reconnect
    { from: "TC-002", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-002", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-002", to: "SW-ACQ-13", verify: "partial" },
    { from: "TC-002", to: "SW-ACQ-04", verify: "partial" },

    { from: "TC-003", to: "SW-GSM-23", verify: "full" }, // tests Active -> Standby + shutdown on < 5% battery
    { from: "TC-003", to: "SW-GSM-25", verify: "partial" }, // will shutdown
    { from: "TC-003", to: "SW-OBR-12", verify: "partial" }, // will shutdown
    { from: "TC-003", to: "SW-GSM-11", verify: "full" },
    { from: "TC-003", to: "SW-GSM-10", verify: "full" },
    { from: "TC-003", to: "SW-GSM-12", verify: "full" },
    { from: "TC-003", to: "SW-GSM-08", verify: "partial" },

    { from: "TC-003", to: "test-001" },
    { from: "TC-003", to: "test-002" },

    { from: "TC-004", to: "SW-OBR-12", verify: "partial" }, // clean exit < 30 s tested; 30 s forced-kill path covered by systemd config inspection
    { from: "TC-004", to: "SW-GSM-25", verify: "full" },
    { from: "TC-004", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-004", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-004", to: "SW-GSM-06", verify: "partial" },
    { from: "TC-004", to: "SW-OBR-06", verify: "partial" },
    { from: "TC-004", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-004", to: "SW-GSM-08", verify: "partial" },

    { from: "TC-004", to: "test-003" },
    { from: "TC-004", to: "test-004" },

    { from: "TC-005", to: "SW-GSM-24", verify: "full" }, // tests invalid config + missing audio file refused
    { from: "TC-005", to: "SW-OBR-11", verify: "partial" },
    { from: "TC-005", to: "SW-GSM-20", verify: "full" }, // tests non-Standby safe state refused
    { from: "TC-005", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-005", to: "SW-GSM-08", verify: "partial" },

    { from: "TC-005", to: "test-005" },

    { from: "TC-006", to: "SW-GSM-03", verify: "full" }, // tests countdown cancellation and 5 s completion to Active
    { from: "TC-006", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-006", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-006", to: "SW-OBR-06", verify: "partial" },
    { from: "TC-006", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-006", to: "SW-GSM-08", verify: "partial" },


    { from: "TC-007", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-06", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-07", verify: "full" }, // lease-less Standby received by mock stim-core <= 2 s
    { from: "TC-007", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-21", verify: "partial" }, // no automatic resume after user commanded Standby
    { from: "TC-007", to: "SW-OBR-06", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-007", to: "SW-GSM-15", verify: "full" }, // DecoderEval > 80% for 3 consecutive samples

    { from: "TC-008", to: "SW-GSM-02", verify: "full" },
    { from: "TC-008", to: "SW-GSM-04", verify: "full" },
    { from: "TC-008", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-008", to: "SW-GSM-06", verify: "partial" },
    { from: "TC-008", to: "SW-OBR-06", verify: "partial" },
    { from: "TC-008", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-008", to: "SW-GSM-07", verify: "partial" },
    { from: "TC-008", to: "SW-GSM-21", verify: "partial" },
    { from: "TC-008", to: "SW-GSM-08", verify: "partial" },

    { from: "TC-009", to: "SW-GSM-17", verify: "full" }, // recording fault announcement and next startup
    { from: "TC-009", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-009", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-009", to: "SW-OBR-06", verify: "partial" },
    { from: "TC-009", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-009", to: "SW-ARC-04", verify: "full" }, // < 512 MiB clean close + fault (write error via unit test)

    { from: "TC-010", to: "SW-ARC-05", verify: "full" }, // representative invalid archiver configs
    { from: "TC-010", to: "SW-ARC-06", verify: "full" }, // < 2 GiB start refusal
    { from: "TC-010", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-010", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-010", to: "SW-GSM-09", verify: "partial" },

    { from: "TC-011", to: "SW-GSM-14", verify: "full" }, // abnormal shutdown announced at next startup
    { from: "TC-011", to: "SW-ARC-09", verify: "full" }, // <= 5 s loss + earlier data readable offline
    { from: "TC-011", to: "SW-OBR-13", verify: "partial" },
    { from: "TC-011", to: "SW-GSM-09", verify: "partial" },

    { from: "TC-012", to: "SW-GSM-19", verify: "full" }, // mock stim-core receives Standby <= 500 ms on fault
    { from: "TC-012", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-012", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-012", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-012", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-012", to: "SW-GSM-18", verify: "partial" },
    { from: "TC-012", to: "SW-GSM-21", verify: "partial" },
    { from: "TC-012", to: "SW-OBR-08", verify: "partial" },

    { from: "TC-013", to: "SW-GSM-16", verify: "full" }, // audio failure at startup and during Active
    { from: "TC-013", to: "SW-GSM-18", verify: "partial" },
    { from: "TC-013", to: "SW-GSM-19", verify: "partial" },
    { from: "TC-013", to: "SW-GSM-21", verify: "partial" }, // stays Standby after clearing audio fault
    { from: "TC-013", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-013", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-013", to: "SW-OBR-08", verify: "partial" },

    { from: "TC-014", to: "SW-GSM-22", verify: "full" }, // 5x Standby retries + shutdown
    { from: "TC-014", to: "SW-GSM-08", verify: "partial" },
    { from: "TC-014", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-014", to: "SW-GSM-09", verify: "partial" },
    { from: "TC-014", to: "SW-GSM-05", verify: "partial" },
    { from: "TC-014", to: "SW-GSM-18", verify: "partial" },

    { from: "TC-015", to: "SW-ARC-01", verify: "full" }, // time and sequence
    { from: "TC-015", to: "SW-ARC-02", verify: "full" }, // visible loss (dropped/skipped sequence)
    { from: "TC-015", to: "SW-ARC-03", verify: "full" }, // recording control
    { from: "TC-015", to: "SW-ARC-07", verify: "full" }, // all registered streams
    { from: "TC-015", to: "SW-ARC-08", verify: "full" }, // sessions

    { from: "TC-016", to: "SW-GSM-13", verify: "full" }, // startup sound <= 30 s (monotonic clock)
    { from: "TC-016", to: "SW-OBR-07", verify: "partial" }, // startup audio only

    { from: "TC-017", to: "SW-AXN-06", verify: "full" },
    { from: "TC-017", to: "SW-AXN-07", verify: "full" },
    { from: "TC-017", to: "SW-AXN-11", verify: "full" },
    { from: "TC-017", to: "SW-AXN-14", verify: "full" },
    { from: "TC-017", to: "SW-OBR-16", verify: "partial" }, // graph admission isolation

    { from: "TC-018", to: "SW-AXN-01", verify: "full" },
    { from: "TC-018", to: "SW-AXN-02", verify: "full" },
    { from: "TC-018", to: "SW-AXN-03", verify: "full" },
    { from: "TC-018", to: "SW-AXN-04", verify: "full" },
    { from: "TC-018", to: "SW-AXN-06", verify: "partial" },
    { from: "TC-018", to: "SW-AXN-07", verify: "partial" },
    { from: "TC-018", to: "SW-AXN-08", verify: "full" },
    { from: "TC-018", to: "SW-AXN-10", verify: "full" },
    { from: "TC-018", to: "SW-AXN-12", verify: "full" },
    { from: "TC-018", to: "SW-AXN-13", verify: "full" },

    { from: "TC-019", to: "SW-AXN-05", verify: "full" },
    { from: "TC-019", to: "SW-AXN-09", verify: "full" },
    { from: "TC-019", to: "SW-AXN-15", verify: "full" },

    { from: "TC-020", to: "SW-ACQ-01", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-02", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-07", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-08", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-16", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-17", verify: "full" },
    { from: "TC-020", to: "SW-ACQ-18", verify: "full" },
    { from: "TC-020", to: "SW-OBR-07", verify: "partial" },
    { from: "TC-020", to: "SW-OBR-11", verify: "partial" },
    { from: "TC-020", to: "SW-OBR-13", verify: "partial" },

    { from: "TC-021", to: "SW-ACQ-03", verify: "full" },
    { from: "TC-021", to: "SW-ACQ-04", verify: "full" },
    { from: "TC-021", to: "SW-ACQ-05", verify: "full" },
    { from: "TC-021", to: "SW-ACQ-06", verify: "full" },
    { from: "TC-021", to: "SW-ACQ-13", verify: "full" },
    { from: "TC-021", to: "SW-OBR-02", verify: "partial" }, // timestamps & gaps covered in TC-022

    { from: "TC-022", to: "SW-ACQ-09", verify: "full" },
    { from: "TC-022", to: "SW-ACQ-10", verify: "full" },
    { from: "TC-022", to: "SW-ACQ-11", verify: "full" }, // relocated from TC-018
    { from: "TC-022", to: "SW-ACQ-12", verify: "full" }, // relocated from TC-018
    { from: "TC-022", to: "SW-ACQ-14", verify: "full" },
    { from: "TC-022", to: "SW-ACQ-15", verify: "full" },

    { from: "TC-023", to: "SW-DEC-01", verify: "full" },
    { from: "TC-023", to: "SW-DEC-02", verify: "full" },
    { from: "TC-023", to: "SW-DEC-03", verify: "full" },
    { from: "TC-023", to: "SW-DEC-05", verify: "full" },
    { from: "TC-023", to: "SW-DEC-06", verify: "full" },

    { from: "TC-024", to: "SW-DEC-04", verify: "full" },
    { from: "TC-024", to: "SW-DEC-07", verify: "full" },
    { from: "TC-024", to: "SW-DEC-08", verify: "full" },
    { from: "TC-024", to: "SW-DEC-09", verify: "full" },
    { from: "TC-024", to: "SW-DEC-10", verify: "full" },
    { from: "TC-024", to: "SW-OBR-03", verify: "full" },
    { from: "TC-024", to: "SW-OBR-05", verify: "full" },

    { from: "TC-025", to: "SW-OBR-04", verify: "full" },

    { from: "TC-026", to: "SW-OBR-16", verify: "full" },
    { from: "TC-026", to: "SW-GSM-21", verify: "full" },
    { from: "TC-026", to: "SW-OBR-05", verify: "partial" },

    { from: "TC-027", to: "SW-PSM-01", verify: "full" },
    { from: "TC-027", to: "SW-PSM-02", verify: "full" },
    { from: "TC-027", to: "SW-PSM-03", verify: "full" },
    { from: "TC-027", to: "SW-PSM-04", verify: "full" },
    { from: "TC-027", to: "SW-PSM-05", verify: "full" },
    { from: "TC-027", to: "SW-PSM-06", verify: "full" },
    { from: "TC-027", to: "SW-PSM-07", verify: "full" },
    { from: "TC-027", to: "SW-PSM-08", verify: "full" },
    { from: "TC-027", to: "SW-PSM-09", verify: "full" },
    { from: "TC-027", to: "SW-PSM-10", verify: "full" },
    { from: "TC-027", to: "SW-PSM-11", verify: "full" },
    { from: "TC-027", to: "SW-PSM-12", verify: "full" },

    { from: "TC-028", to: "SW-ABS-01", verify: "full" },
    { from: "TC-028", to: "SW-ABS-02", verify: "full" },
    { from: "TC-028", to: "SW-ABS-03", verify: "full" },
    { from: "TC-028", to: "SW-ABS-04", verify: "full" },
    { from: "TC-028", to: "SW-ABS-05", verify: "full" },
    { from: "TC-028", to: "SW-ABS-06", verify: "full" },
    { from: "TC-028", to: "SW-ABS-07", verify: "full" },
    { from: "TC-028", to: "SW-ABS-08", verify: "full" },
    { from: "TC-028", to: "SW-ABS-09", verify: "full" },

    { from: "TC-029", to: "SW-OBR-10", verify: "full" },
    { from: "TC-029", to: "SW-OBR-14", verify: "full" },
    { from: "TC-029", to: "SW-OBR-15", verify: "full" },
]
};
